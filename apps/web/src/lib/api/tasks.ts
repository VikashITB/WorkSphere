export type TaskStatus = "todo" | "in_progress" | "done";

export interface Task {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  version: number;
  updated_at?: string;
}

export interface TaskUpdate {
  title: string;
  status: TaskStatus;
  expectedVersion: number;
}

export class TaskApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly current?: Task,
  ) {
    super(message);
    this.name = "TaskApiError";
  }
}

async function parseResponse(response: Response): Promise<Record<string, unknown>> {
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401 && typeof window !== "undefined") window.location.href = new URL("/login", window.location.origin).toString();
    const error = body.error as { message?: string } | undefined;
    throw new TaskApiError(error?.message ?? "The task request failed.", response.status, body.current as Task | undefined);
  }
  return body as Record<string, unknown>;
}

export async function fetchTasks(): Promise<Task[]> {
  const response = await fetch("/api/tasks");
  const body = await parseResponse(response);
  return (body.data ?? []) as Task[];
}

export async function updateTask(taskId: string, input: TaskUpdate): Promise<Task> {
  const response = await fetch(`/api/tasks/${taskId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const body = await parseResponse(response);
  return body.data as Task;
}
