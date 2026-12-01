import { SignJWT } from "jose";
import { describe, expect, it, vi } from "vitest";

const { createSession, redirect } = vi.hoisted(() => ({
  createSession: vi.fn(),
  redirect: vi.fn((path: string) => { throw new Error(`REDIRECT:${path}`); }),
}));

vi.mock("@/lib/auth/session", () => ({ createSession, deleteSession: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect }));

import { login } from "./actions";

async function accessToken(role: string, orgId = "org-1") {
  return new SignJWT({ role, orgId }).setSubject("user-1").setProtectedHeader({ alg: "HS256" }).sign(new Uint8Array(32));
}

describe("real login action", () => {
  it("stores API tokens and redirects according to the API role", async () => {
    const token = await accessToken("owner");
    vi.spyOn(global, "fetch").mockResolvedValue(new Response(JSON.stringify({ accessToken: token, refreshToken: "refresh-token" }), { status: 200 }));
    const form = new FormData();
    form.set("email", "owner@acme.demo");
    form.set("password", "demo-password");

    await expect(login({ error: null }, form)).rejects.toThrow("REDIRECT:/owner/dashboard");
    expect(createSession).toHaveBeenCalledWith(expect.objectContaining({ role: "organization_owner", organizationId: "org-1", accessToken: token, refreshToken: "refresh-token" }));
  });

  it("returns a safe error for invalid credentials", async () => {
    vi.spyOn(global, "fetch").mockResolvedValue(new Response(JSON.stringify({ error: { message: "Invalid email or password." } }), { status: 401 }));
    const form = new FormData();
    form.set("email", "owner@acme.demo");
    form.set("password", "wrong");
    await expect(login({ error: null }, form)).resolves.toEqual({ error: "Unable to sign in with those credentials." });
  });
});
