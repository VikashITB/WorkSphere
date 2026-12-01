import "server-only";

import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import type { WorkspaceRole } from "@/types/workspace";
import { hasRequiredRole } from "@/lib/permissions/role-check";

const COOKIE_NAME = "worksphere_session";
const SESSION_DURATION = 30 * 60;

const VALID_ROLES: readonly WorkspaceRole[] = [
  "platform_admin",
  "organization_owner",
  "project_manager",
  "team_member",
];

export interface WorkspaceSession {
  userId: string;
  role: WorkspaceRole;
  organizationId: string | null;
  accessToken?: string;
  refreshToken?: string;
}

function getSessionKey(): Uint8Array {
  const secret = process.env.WORKSPHERE_SESSION_SECRET;

  if (!secret) {
    throw new Error("WORKSPHERE_SESSION_SECRET is not configured.");
  }

  const key = Buffer.from(secret, "base64");

  if (key.length !== 32) {
    throw new Error("Invalid session secret configuration.");
  }

  return new Uint8Array(key);
}

function isWorkspaceRole(value: unknown): value is WorkspaceRole {
  return (
    typeof value === "string" &&
    VALID_ROLES.includes(value as WorkspaceRole)
  );
}

export async function createSession(
  session: WorkspaceSession
): Promise<void> {
  const token = await new SignJWT({
    role: session.role,
    organizationId: session.organizationId,
    accessToken: session.accessToken,
    refreshToken: session.refreshToken,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(session.userId)
    .setIssuer("worksphere")
    .setAudience("worksphere-web")
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DURATION}s`)
    .sign(getSessionKey());

  const cookieStore = await cookies();

  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DURATION,
  });
}

export async function getSession(): Promise<WorkspaceSession | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(COOKIE_NAME)?.value;

    if (!token) {
      return null;
    }

    const { payload } = await jwtVerify(token, getSessionKey(), {
      algorithms: ["HS256"],
      issuer: "worksphere",
      audience: "worksphere-web",
    });

    if (
      typeof payload.sub !== "string" ||
      !isWorkspaceRole(payload.role)
    ) {
      return null;
    }

    return {
      userId: payload.sub,
      role: payload.role,
      organizationId:
        typeof payload.organizationId === "string"
          ? payload.organizationId
          : null,
      accessToken:
        typeof payload.accessToken === "string" ? payload.accessToken : undefined,
      refreshToken:
        typeof payload.refreshToken === "string" ? payload.refreshToken : undefined,
    };
  } catch {
    return null;
  }
}

export async function requireRole(
  allowedRoles: readonly WorkspaceRole[]
): Promise<WorkspaceSession> {
  const session = await getSession();

  if (!session) {
    redirect("/login");
  }

  if (!hasRequiredRole(session.role, allowedRoles)) {
    redirect("/unauthorized");
  }

  return session;
}

export async function deleteSession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}
