import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { Task } from "@/lib/api/tasks";
import { TaskEditForm } from "./task-form";

const task: Task = { id: "task-1", title: "Review plan", description: "", status: "todo", version: 4 };

function response(body: unknown, ok = true, status = 200): Response {
  return { ok, status, json: async () => body } as Response;
}

describe("TaskEditForm", () => {
  it("renders validation errors for an invalid title", async () => {
    const fetchMock = vi.spyOn(global, "fetch");
    render(<TaskEditForm taskId={task.id} initialTask={task} />);
    fireEvent.change(screen.getByLabelText("Title"), { target: { value: "   " } });
    fireEvent.click(screen.getByRole("button", { name: "Save task" }));
    expect(await screen.findByText("Title is required.")).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("sends the loaded expectedVersion on a successful save", async () => {
    localStorage.setItem("worksphere_access_token", "token");
    const fetchMock = vi.spyOn(global, "fetch").mockResolvedValue(response({ data: { ...task, title: "Updated", version: 5 } }));
    render(<TaskEditForm taskId={task.id} initialTask={task} />);
    fireEvent.change(screen.getByLabelText("Title"), { target: { value: "Updated" } });
    fireEvent.change(screen.getByLabelText("Status"), { target: { value: "done" } });
    fireEvent.click(screen.getByRole("button", { name: "Save task" }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining(`/tasks/${task.id}`), expect.objectContaining({
      method: "PATCH",
      body: JSON.stringify({ title: "Updated", status: "done", expectedVersion: 4 }),
    }));
    expect(await screen.findByText("Task saved.")).toBeInTheDocument();
  });

  it("shows the conflict banner and reloads the latest task values and version", async () => {
    localStorage.setItem("worksphere_access_token", "token");
    const latest = { ...task, title: "Changed by another user", status: "in_progress" as const, version: 5 };
    const fetchMock = vi.spyOn(global, "fetch")
      .mockResolvedValueOnce(response({ error: { message: "The task changed since it was loaded." }, current: latest }, false, 409))
      .mockResolvedValueOnce(response({ data: [latest] }));
    render(<TaskEditForm taskId={task.id} initialTask={task} />);
    fireEvent.change(screen.getByLabelText("Title"), { target: { value: "My stale edit" } });
    fireEvent.click(screen.getByRole("button", { name: "Save task" }));
    expect(await screen.findByText("Someone else changed this task")).toBeInTheDocument();
    expect(screen.getByText("Latest title: Changed by another user. Latest status: In progress.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Reload latest" }));
    await waitFor(() => expect(screen.getByLabelText("Title")).toHaveValue("Changed by another user"));
    expect(screen.getByLabelText("Status")).toHaveValue("in_progress");
    fireEvent.change(screen.getByLabelText("Title"), { target: { value: "Final edit" } });
    fireEvent.click(screen.getByRole("button", { name: "Save task" }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(3));
    expect(fetchMock.mock.calls[2][1]).toEqual(expect.objectContaining({ body: JSON.stringify({ title: "Final edit", status: "in_progress", expectedVersion: 5 }) }));
  });
});
