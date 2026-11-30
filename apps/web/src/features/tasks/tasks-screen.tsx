"use client";

import { TaskEditForm } from "./task-form";
import { TaskList } from "./task-list";

export function TasksScreen({ taskId, editPath }: { taskId?: string; editPath: string }) {
  return <div className="space-y-6"><div><p className="text-xs font-semibold uppercase tracking-widest text-indigo-600">Project management</p><h1 className="mt-2 text-3xl font-bold text-slate-900">Tasks</h1><p className="mt-2 text-sm text-slate-500">Edit a task using optimistic version checks.</p></div>{taskId ? <TaskEditForm taskId={taskId} /> : <TaskList editPath={editPath} />}</div>;
}
