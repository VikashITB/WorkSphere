"use client";

import { useEffect, useState } from "react";
import { fetchTasks, getStoredAccessToken, type Task } from "@/lib/api/tasks";

export function TaskList({ editPath }: { editPath: string }) {
  const storedToken = getStoredAccessToken();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(Boolean(storedToken));
  const [error, setError] = useState(storedToken ? "" : "An API access token is required. Store it as worksphere_access_token to load tasks.");

  useEffect(() => {
    if (storedToken) fetchTasks(storedToken).then(setTasks).catch((reason: unknown) => setError(reason instanceof Error ? reason.message : "Unable to load tasks.")).finally(() => setLoading(false));
  }, [storedToken]);

  if (loading) return <p role="status">Loading tasks…</p>;
  if (error) return <p role="alert">{error}</p>;
  if (tasks.length === 0) return <p role="status">No tasks found.</p>;

  return <ul aria-label="Tasks" className="space-y-3">{tasks.map((task) => <li key={task.id} className="rounded-xl border border-slate-200 bg-white p-4"><a href={`${editPath}/${task.id}`} className="font-semibold text-indigo-700 underline">{task.title}</a><p className="mt-1 text-sm text-slate-500">{task.status} · version {task.version}</p></li>)}</ul>;
}
