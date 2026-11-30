import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { TaskList } from "./task-list";

describe("TaskList", () => {
  it("shows loading then empty state", async () => {
    localStorage.setItem("worksphere_access_token", "token");
    vi.spyOn(global, "fetch").mockResolvedValue({ ok: true, status: 200, json: async () => ({ data: [] }) } as Response);
    render(<TaskList editPath="/manager/tasks" />);
    expect(screen.getByRole("status")).toHaveTextContent("Loading tasks");
    expect(await screen.findByText("No tasks found.")).toBeInTheDocument();
  });

  it("shows a load error", async () => {
    localStorage.setItem("worksphere_access_token", "token");
    vi.spyOn(global, "fetch").mockRejectedValue(new Error("API unavailable"));
    render(<TaskList editPath="/manager/tasks" />);
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("API unavailable"));
  });
});
