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

function apiUrl(path: string): string {
  const base = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1";
  return `${base}${path}`;
}

function authHeaders(accessToken: string): HeadersInit {
  return {
    Authorization: `Bearer ${accessToken}`,
    "Content-Type": "application/json",
  };
}

async function parseResponse(response: Response): Promise<Record<string, unknown>> {
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = body.error as { message?: string } | undefined;
    throw new TaskApiError(error?.message ?? "The task request failed.", response.status, body.current as Task | undefined);
  }
  return body as Record<string, unknown>;
}

export async function fetchTasks(accessToken: string): Promise<Task[]> {
  const response = await fetch(apiUrl("/tasks"), {
    headers: authHeaders(accessToken),
  });
  const body = await parseResponse(response);
  return (body.data ?? []) as Task[];
}

export async function updateTask(accessToken: string, taskId: string, input: TaskUpdate): Promise<Task> {
  const response = await fetch(apiUrl(`/tasks/${taskId}`), {
    method: "PATCH",
    headers: authHeaders(accessToken),
    body: JSON.stringify(input),
  });
  const body = await parseResponse(response);
  return body.data as Task;
}

export function getStoredAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem("worksphere_access_token");
}
