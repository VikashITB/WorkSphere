import { describe, expect, it } from "vitest";
import { loginSchema } from "./login-schema";

describe("Login validation", () => {
  it("accepts email and password", () => {
    expect(loginSchema.safeParse({ email: "owner@acme.demo", password: "demo-password" }).success).toBe(true);
  });

  it("rejects invalid credentials input", () => {
    expect(loginSchema.safeParse({ email: "not-an-email", password: "" }).success).toBe(false);
  });
});
