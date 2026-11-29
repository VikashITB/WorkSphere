"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  Bell,
  Building2,
  CheckSquare,
  Flag,
  FolderKanban,
  LayoutDashboard,
  Menu,
  ShieldCheck,
  Settings,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";

import { workspaceConfig } from "@/lib/navigation";
import { logout } from "@/features/auth/actions";
import type { NavigationIcon, WorkspaceRole } from "@/types/workspace";

const iconMap: Record<NavigationIcon, LucideIcon> = {
  dashboard: LayoutDashboard,
  organizations: Building2,
  users: Users,
  projects: FolderKanban,
  tasks: CheckSquare,
  teams: Users,
  milestones: Flag,
  notifications: Bell,
  activity: Activity,
  settings: Settings,
};

interface WorkspaceShellProps {
  role: WorkspaceRole;
  children: ReactNode;
}

export function WorkspaceShell({
  role,
  children,
}: WorkspaceShellProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const config = workspaceConfig[role];

  return (
    <div className="min-h-screen bg-[#f7f8fc] text-slate-900">

      {mobileOpen && (
        <button
          aria-label="Close navigation overlay"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/40 lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[260px] flex-col border-r border-slate-200 bg-white transition-transform duration-200 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        } lg:translate-x-0`}
      >
        <div className="flex h-[76px] items-center justify-between border-b border-slate-100 px-6">
          <Link href="/" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <ShieldCheck size={22} />
            </div>
            <div>
              <p className="text-lg font-bold tracking-tight">WorkSphere</p>
              <p className="text-[11px] text-slate-500">Workspace Platform</p>
            </div>
          </Link>

          <button
            aria-label="Close menu"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-2 hover:bg-slate-100 lg:hidden"
          >
            <X size={19} />
          </button>
        </div>

        <div className="border-b border-slate-100 px-5 py-5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-slate-400">
            Current workspace
          </p>
          <p className="mt-2 truncate text-sm font-semibold text-slate-800">
            {config.workspaceName}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {config.roleLabel}
          </p>
        </div>

        <nav
          aria-label="Main navigation"
          className="flex-1 space-y-1 overflow-y-auto px-3 py-5"
        >
          <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[0.15em] text-slate-400">
            Workspace
          </p>

          {config.navigation.map((item) => {
            const Icon = iconMap[item.icon];
            const active =
              pathname === item.href ||
              pathname.startsWith(`${item.href}/`);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-3 rounded-xl px-3 py-3 text-[13px] font-medium transition-colors ${
                  active
                    ? "bg-indigo-50 text-indigo-700"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                <Icon size={18} strokeWidth={1.8} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-slate-100 p-4">
          <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-sm font-bold text-indigo-700">
              {config.initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold">
                {config.userName}
              </p>
              <p className="truncate text-[10px] text-slate-500">
                {config.roleLabel}
              </p>
            </div>
          </div>

          <form action={logout} className="mt-3">
            <button
              type="submit"
              className="w-full rounded-xl px-3 py-2.5 text-left text-sm font-medium text-slate-600 transition hover:bg-red-50 hover:text-red-600"
            >
              Sign out
            </button>
          </form>
        </div>
      </aside>

      <div className="min-h-screen lg:pl-[260px]">
        <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-8">
          <div className="flex items-center gap-3">
            <button
              aria-label="Open navigation"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 hover:bg-slate-100 lg:hidden"
            >
              <Menu size={21} />
            </button>

            <div>
              <p className="text-sm font-semibold text-slate-800">
                WorkSphere
              </p>
              <p className="hidden text-[11px] text-slate-400 sm:block">
                Project management and collaboration
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden text-xs text-slate-500 sm:block">
              {config.roleLabel}
            </span>

            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">
              {config.initials}
            </div>
          </div>
        </header>

        <main
          id="main-content"
          className="mx-auto w-full max-w-[1600px] p-4 sm:p-8"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
