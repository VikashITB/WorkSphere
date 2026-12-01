import { describe, expect, it, vi } from "vitest";

const { callApi } = vi.hoisted(() => ({ callApi: vi.fn() }));
vi.mock("@/lib/api/server", () => ({ callApi }));

import { PATCH } from "./route";

describe("task PATCH proxy", () => {
  it("preserves the API conflict status and current task", async () => {
    const body = { error: { code: "TASK_VERSION_CONFLICT" }, current: { id: "task-1", version: 5 } };
    callApi.mockResolvedValue(new Response(JSON.stringify(body), { status: 409, headers: { "Content-Type": "application/json" } }));
    const response = await PATCH(new Request("http://localhost/api/tasks/task-1", { method: "PATCH", body: "{}" }), { params: Promise.resolve({ id: "task-1" }) });
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual(body);
  });
});
