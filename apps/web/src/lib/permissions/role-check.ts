import type { WorkspaceRole } from "@/types/workspace";

export function hasRequiredRole(
  actualRole: WorkspaceRole,
  allowedRoles: readonly WorkspaceRole[]
): boolean {
  return allowedRoles.includes(actualRole);
}
