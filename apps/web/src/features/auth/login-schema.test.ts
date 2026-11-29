import { describe, expect, it } from "vitest";
import { loginSchema } from "./login-schema";

describe("Login role validation", () => {
  it("accepts a valid platform administrator role", () => {
    const result = loginSchema.safeParse({
      role: "platform_admin",
    });

    expect(result.success).toBe(true);
  });

  it("accepts all four supported roles", () => {
    const roles = [
      "platform_admin",
      "organization_owner",
      "project_manager",
      "team_member",
    ];

    for (const role of roles) {
      expect(loginSchema.safeParse({ role }).success).toBe(true);
    }
  });

  it("rejects an unsupported role", () => {
    const result = loginSchema.safeParse({
      role: "super_admin",
    });

    expect(result.success).toBe(false);
  });

  it("rejects a missing role", () => {
    expect(loginSchema.safeParse({}).success).toBe(false);
  });

  it("rejects a null role", () => {
    expect(
      loginSchema.safeParse({ role: null }).success
    ).toBe(false);
  });
});
