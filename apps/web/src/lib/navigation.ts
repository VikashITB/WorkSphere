import type { WorkspaceConfig, WorkspaceRole } from "@/types/workspace";

export const workspaceConfig: Record<WorkspaceRole, WorkspaceConfig> = {
  platform_admin: {
    role: "platform_admin",
    roleLabel: "Platform Administrator",
    workspaceName: "Platform Console",
    userName: "Alex Morgan",
    userEmail: "admin@worksphere.demo",
    initials: "AM",
    navigation: [
      { label: "Overview", href: "/admin/dashboard", icon: "dashboard" },
      { label: "Organizations", href: "/admin/organizations", icon: "organizations" },
      { label: "User Directory", href: "/admin/users", icon: "users" },
      { label: "Audit Logs", href: "/admin/audit-logs", icon: "activity" },
      { label: "Settings", href: "/admin/settings", icon: "settings" },
    ],
  },

  organization_owner: {
    role: "organization_owner",
    roleLabel: "Organization Owner",
    workspaceName: "Acme Corporation",
    userName: "Sarah Johnson",
    userEmail: "sarah@acme.demo",
    initials: "SJ",
    navigation: [
      { label: "Overview", href: "/owner/dashboard", icon: "dashboard" },
      { label: "Projects", href: "/owner/projects", icon: "projects" },
      { label: "Teams", href: "/owner/teams", icon: "teams" },
      { label: "Members", href: "/owner/members", icon: "users" },
      { label: "Settings", href: "/owner/settings", icon: "settings" },
    ],
  },

  project_manager: {
    role: "project_manager",
    roleLabel: "Project Manager",
    workspaceName: "Acme Corporation",
    userName: "David Wilson",
    userEmail: "david@acme.demo",
    initials: "DW",
    navigation: [
      { label: "Overview", href: "/manager/dashboard", icon: "dashboard" },
      { label: "Projects", href: "/manager/projects", icon: "projects" },
      { label: "Tasks", href: "/manager/tasks", icon: "tasks" },
      { label: "Milestones", href: "/manager/milestones", icon: "milestones" },
      { label: "Team", href: "/manager/team", icon: "teams" },
    ],
  },

  team_member: {
    role: "team_member",
    roleLabel: "Team Member",
    workspaceName: "Acme Corporation",
    userName: "Chris Anderson",
    userEmail: "chris@acme.demo",
    initials: "CA",
    navigation: [
      { label: "My Dashboard", href: "/member/dashboard", icon: "dashboard" },
      { label: "My Tasks", href: "/member/tasks", icon: "tasks" },
      { label: "Projects", href: "/member/projects", icon: "projects" },
      { label: "Notifications", href: "/member/notifications", icon: "notifications" },
    ],
  },
};
