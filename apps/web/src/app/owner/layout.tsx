import { Suspense, type ReactNode } from "react";
import { ProtectedWorkspace } from "@/components/auth/protected-workspace";

export default function WorkspaceLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50">
          <p className="text-sm text-slate-500">
            Verifying workspace access...
          </p>
        </div>
      }
    >
      <ProtectedWorkspace role="organization_owner">
        {children}
      </ProtectedWorkspace>
    </Suspense>
  );
}
