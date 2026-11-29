import { describe, expect, it } from "vitest";

import { workspaceConfig } from "./navigation";

describe("platform admin navigation", () => {
  it("uses implemented admin destinations", () => {
    expect(workspaceConfig.platform_admin.navigation.map((item) => item.href)).toEqual([
      "/admin/dashboard",
      "/admin/organizations",
      "/admin/users",
      "/admin/audit-logs",
      "/admin/settings",
    ]);
  });

  it.each([
    ["organization_owner", ["/owner/dashboard", "/owner/projects", "/owner/teams", "/owner/members", "/owner/settings"]],
    ["project_manager", ["/manager/dashboard", "/manager/projects", "/manager/tasks", "/manager/milestones", "/manager/team"]],
    ["team_member", ["/member/dashboard", "/member/tasks", "/member/projects", "/member/notifications"]],
  ] as const)("keeps every %s destination explicit", (role, expected) => {
    expect(workspaceConfig[role].navigation.map((item) => item.href)).toEqual(expected);
  });
});
