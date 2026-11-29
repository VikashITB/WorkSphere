import "server-only";

import type { ReactNode } from "react";

import { WorkspaceShell } from "@/components/layout/workspace-shell";
import { requireRole } from "@/lib/auth/session";
import type { WorkspaceRole } from "@/types/workspace";

interface ProtectedWorkspaceProps {
  role: WorkspaceRole;
  children: ReactNode;
}

export async function ProtectedWorkspace({
  role,
  children,
}: ProtectedWorkspaceProps) {
  await requireRole([role]);

  return (
    <WorkspaceShell role={role}>
      {children}
    </WorkspaceShell>
  );
}
