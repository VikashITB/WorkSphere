import { describe, expect, it } from "vitest";
import { hasRequiredRole } from "./role-check";

describe("Workspace role authorization", () => {
  it("allows a matching administrator role", () => {
    expect(
      hasRequiredRole("platform_admin", ["platform_admin"])
    ).toBe(true);
  });

  it("denies a team member access to the administrator role", () => {
    expect(
      hasRequiredRole("team_member", ["platform_admin"])
    ).toBe(false);
  });

  it("denies a project manager access to the owner role", () => {
    expect(
      hasRequiredRole("project_manager", ["organization_owner"])
    ).toBe(false);
  });

  it("allows a role explicitly included in multiple permitted roles", () => {
    expect(
      hasRequiredRole("project_manager", [
        "organization_owner",
        "project_manager",
      ])
    ).toBe(true);
  });

  it("denies access when no roles are permitted", () => {
    expect(hasRequiredRole("team_member", [])).toBe(false);
  });
});
