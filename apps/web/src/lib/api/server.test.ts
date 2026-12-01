import { describe, expect, it, vi } from "vitest";

const { getSession } = vi.hoisted(() => ({ getSession: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth/session", () => ({ getSession }));

import { callApi } from "./server";

describe("server API proxy", () => {
  it("forwards the session access token", async () => {
    getSession.mockResolvedValue({ accessToken: "access-token" });
    const fetchMock = vi.spyOn(global, "fetch").mockResolvedValue(new Response(JSON.stringify({ data: [] }), { status: 200 }));
    await callApi("/tasks");
    expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining("/tasks"), expect.objectContaining({ headers: { Authorization: "Bearer access-token" }, cache: "no-store" }));
  });

  it("returns an unauthenticated response without a session", async () => {
    getSession.mockResolvedValue(null);
    const response = await callApi("/tasks");
    expect(response.status).toBe(401);
  });
});
