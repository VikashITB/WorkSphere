"use server";

import { redirect } from "next/navigation";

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

  const result = loginSchema.safeParse({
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
  await deleteSession();
  redirect("/login");
}
