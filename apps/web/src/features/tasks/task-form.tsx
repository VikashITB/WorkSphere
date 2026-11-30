"use client";

import { useEffect, useState } from "react";
import { z } from "zod";

import { fetchTasks, getStoredAccessToken, TaskApiError, updateTask, type Task, type TaskStatus } from "@/lib/api/tasks";

const taskFormSchema = z.object({
  title: z.string().trim().min(1, "Title is required.").max(200, "Title must be 200 characters or fewer."),
  status: z.enum(["todo", "in_progress", "done"]),
});

type TaskFormValues = z.infer<typeof taskFormSchema>;
type FieldErrors = Partial<Record<keyof TaskFormValues, string>>;

const statusLabels: Record<TaskStatus, string> = {
  todo: "To do",
  in_progress: "In progress",
  done: "Done",
};

function valuesFromTask(task: Task): TaskFormValues {
  return { title: task.title, status: task.status };
}

export function TaskEditForm({ taskId, initialTask }: { taskId: string; initialTask?: Task }) {
  const storedToken = getStoredAccessToken();
  const [task, setTask] = useState<Task | undefined>(initialTask);
  const [values, setValues] = useState<TaskFormValues>(initialTask ? valuesFromTask(initialTask) : { title: "", status: "todo" });
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [loadError, setLoadError] = useState(initialTask || storedToken ? "" : "An API access token is required. Store it as worksphere_access_token to load tasks.");
  const [saveError, setSaveError] = useState("");
  const [conflictTask, setConflictTask] = useState<Task | undefined>();
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(!initialTask && Boolean(storedToken));
  const [saved, setSaved] = useState(false);

  async function loadLatest() {
    const token = getStoredAccessToken();
    if (!token) {
      setLoadError("An API access token is required. Store it as worksphere_access_token to load tasks.");
      setLoading(false);
      return;
    }
    setLoading(true);
    setLoadError("");
    try {
      const tasks = await fetchTasks(token);
      const latest = tasks.find((item) => item.id === taskId);
      if (!latest) throw new Error("Task not found.");
      setTask(latest);
      setValues(valuesFromTask(latest));
      setConflictTask(undefined);
      setSaveError("");
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Unable to load this task.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!initialTask && storedToken) void Promise.resolve().then(() => loadLatest());
    // The task ID is the only input for this screen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialTask, storedToken, taskId]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaved(false);
    setSaveError("");
    const parsed = taskFormSchema.safeParse(values);
    if (!parsed.success) {
      const nextErrors: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0] as keyof TaskFormValues;
        nextErrors[field] = issue.message;
      }
      setFieldErrors(nextErrors);
      return;
    }
    setFieldErrors({});
    const token = getStoredAccessToken();
    if (!token || !task) {
      setSaveError("This task is not ready to save.");
      return;
    }
    setSaving(true);
    try {
      const updated = await updateTask(token, task.id, { ...parsed.data, expectedVersion: task.version });
      setTask(updated);
      setValues(valuesFromTask(updated));
      setSaved(true);
    } catch (error) {
      if (error instanceof TaskApiError && error.status === 409 && error.current) {
        setConflictTask(error.current);
        setSaveError("");
      } else {
        setSaveError(error instanceof Error ? error.message : "Unable to save this task.");
      }
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <p role="status">Loading task…</p>;
  if (loadError) return <p role="alert">{loadError}</p>;
  if (!task) return <p role="alert">Task not found.</p>;

  return (
    <section aria-labelledby="task-edit-title" className="max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h1 id="task-edit-title" className="text-xl font-bold text-slate-900">Edit task</h1>
      {conflictTask && (
        <div role="alert" className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          <p className="font-semibold">Someone else changed this task</p>
          <p className="mt-1">Latest title: {conflictTask.title}. Latest status: {statusLabels[conflictTask.status]}.</p>
          <button type="button" onClick={() => void loadLatest()} className="mt-3 rounded-lg border border-amber-400 px-3 py-2 font-semibold hover:bg-amber-100">Reload latest</button>
        </div>
      )}
      {saveError && <p role="alert" className="mt-4 text-sm text-red-700">{saveError}</p>}
      {saved && <p role="status" className="mt-4 text-sm text-green-700">Task saved.</p>}
      <form onSubmit={submit} noValidate className="mt-6 space-y-5">
        <div>
          <label htmlFor="task-title" className="block text-sm font-semibold text-slate-700">Title</label>
          <input id="task-title" value={values.title} onChange={(event) => setValues({ ...values, title: event.target.value })} aria-invalid={Boolean(fieldErrors.title)} aria-describedby={fieldErrors.title ? "task-title-error" : undefined} className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2.5" />
          {fieldErrors.title && <p id="task-title-error" className="mt-1 text-sm text-red-700">{fieldErrors.title}</p>}
        </div>
        <div>
          <label htmlFor="task-status" className="block text-sm font-semibold text-slate-700">Status</label>
          <select id="task-status" value={values.status} onChange={(event) => setValues({ ...values, status: event.target.value as TaskStatus })} className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2.5">
            {Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
          {fieldErrors.status && <p className="mt-1 text-sm text-red-700">{fieldErrors.status}</p>}
        </div>
        <button type="submit" disabled={saving} className="rounded-xl bg-indigo-600 px-4 py-2.5 font-semibold text-white disabled:opacity-60">{saving ? "Saving…" : "Save task"}</button>
      </form>
    </section>
  );
}
