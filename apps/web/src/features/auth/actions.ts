"use server";

import { redirect } from "next/navigation";
import { decodeJwt } from "jose";
import { z } from "zod";

import {
  createSession,
  deleteSession,
} from "@/lib/auth/session";

import { loginSchema } from "./login-schema";
import type { WorkspaceRole } from "@/types/workspace";

type LoginState = {
  error: string | null;
};

const destinations: Record<WorkspaceRole, string> = {
  platform_admin: "/admin/dashboard",
  organization_owner: "/owner/dashboard",
  project_manager: "/manager/dashboard",
  team_member: "/member/dashboard",
};

const demoIdentities: Record<
  WorkspaceRole,
  { userId: string; organizationId: string | null }
> = {
  platform_admin: {
    userId: "demo-platform-admin",
    organizationId: null,
  },
  organization_owner: {
    userId: "demo-organization-owner",
    organizationId: "demo-acme",
  },
  project_manager: {
    userId: "demo-project-manager",
    organizationId: "demo-acme",
  },
  team_member: {
    userId: "demo-team-member",
    organizationId: "demo-acme",
  },
};

const demoRoleSchema = z.object({
  role: z.enum(["platform_admin", "organization_owner", "project_manager", "team_member"]),
});

const apiUrl = (path: string) => `${process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1"}${path}`;

function mapApiRole(role: unknown): { role: WorkspaceRole; organizationId: string | null } | null {
  if (role === "platform_admin") return { role, organizationId: null };
  if (role === "owner") return { role: "organization_owner", organizationId: null };
  if (role === "project_manager") return { role, organizationId: null };
  if (role === "member") return { role: "team_member", organizationId: null };
  return null;
}

export async function login(_previousState: LoginState, formData: FormData): Promise<LoginState> {
  const result = loginSchema.safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!result.success) return { error: result.error.issues[0]?.message ?? "Enter your email and password." };
  let destination: string;
  try {
    const response = await fetch(apiUrl("/auth/login"), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(result.data), cache: "no-store" });
    if (!response.ok) return { error: "Unable to sign in with those credentials." };
    const body = await response.json() as { accessToken?: unknown; refreshToken?: unknown };
    if (typeof body.accessToken !== "string" || typeof body.refreshToken !== "string") return { error: "Unable to sign in right now." };
    const claims = decodeJwt(body.accessToken);
    const mapped = mapApiRole(claims.role);
    if (!mapped || typeof claims.sub !== "string") return { error: "Your account is not supported by this web app." };
    await createSession({ userId: claims.sub, role: mapped.role, organizationId: typeof claims.orgId === "string" ? claims.orgId : mapped.organizationId, accessToken: body.accessToken, refreshToken: body.refreshToken });
    destination = destinations[mapped.role];
  } catch {
    return { error: "Unable to sign in right now." };
  }
  redirect(destination);
}

export async function demoLogin(
  _previousState: LoginState,
  formData: FormData
): Promise<LoginState> {
  if (
    process.env.NODE_ENV === "production" ||
    process.env.WORKSPHERE_ENABLE_DEMO_AUTH !== "true"
  ) {
    return {
      error: "Development demo authentication is disabled.",
    };
  }

  const result = demoRoleSchema.safeParse({
    role: formData.get("role"),
  });

  if (!result.success) {
    return {
      error: "Please select a valid workspace role.",
    };
  }

  const role = result.data.role;
  const identity = demoIdentities[role];

  await createSession({
    userId: identity.userId,
    role,
    organizationId: identity.organizationId,
  });

  redirect(destinations[role]);
}

export async function logout(): Promise<void> {
  const { getSession } = await import("@/lib/auth/session");
  const session = await getSession();
  if (session?.refreshToken) {
    await fetch(apiUrl("/auth/logout"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: session.refreshToken }),
      cache: "no-store",
    }).catch(() => undefined);
  }
  await deleteSession();
  redirect("/login");
}
