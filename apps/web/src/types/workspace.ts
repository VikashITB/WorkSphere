export type WorkspaceRole =
  | "platform_admin"
  | "organization_owner"
  | "project_manager"
  | "team_member";

export type NavigationIcon =
  | "dashboard"
  | "organizations"
  | "users"
  | "projects"
  | "tasks"
  | "teams"
  | "milestones"
  | "notifications"
  | "activity"
  | "settings";

export interface NavigationItem {
  label: string;
  href: string;
  icon: NavigationIcon;
}

export interface WorkspaceConfig {
  role: WorkspaceRole;
  roleLabel: string;
  workspaceName: string;
  userName: string;
  userEmail: string;
  initials: string;
  navigation: NavigationItem[];
}
