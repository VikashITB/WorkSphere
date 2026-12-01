"use client";

import { Search, Users, FolderKanban, CheckSquare, Bell, Settings, Flag, X, Plus, Trash2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { ProjectForm } from "@/features/projects/project-form";
import type { ProjectFormValues } from "@/features/projects/project-schema";

type PageKind = "projects" | "teams" | "members" | "tasks" | "milestones" | "team" | "notifications" | "settings";

const records: Record<Exclude<PageKind, "settings">, Array<Record<string, string>>> = {
  projects: [
    { name: "Website Redesign", detail: "Product & Design", status: "On track", owner: "Sarah Johnson" },
    { name: "Mobile Application", detail: "Engineering", status: "On track", owner: "David Wilson" },
    { name: "CRM Integration", detail: "Operations", status: "At risk", owner: "Maya Patel" },
  ],
  teams: [
    { name: "Engineering", detail: "Builds and maintains platform experiences", status: "12 members" },
    { name: "Product & Design", detail: "Shapes customer and product outcomes", status: "8 members" },
    { name: "Operations", detail: "Keeps organization delivery moving", status: "6 members" },
  ],
  members: [
    { name: "Sarah Johnson", detail: "sarah@acme.demo", status: "Organization Owner", organization: "Acme Corporation" },
    { name: "David Wilson", detail: "david@acme.demo", status: "Project Manager", organization: "Engineering" },
    { name: "Chris Anderson", detail: "chris@acme.demo", status: "Team Member", organization: "Product & Design" },
  ],
  tasks: [
    { name: "Review mobile test plan", detail: "Mobile Application", status: "In progress", owner: "Chris Anderson" },
    { name: "Approve homepage copy", detail: "Website Redesign", status: "To do", owner: "Sarah Johnson" },
    { name: "Prepare integration notes", detail: "CRM Integration", status: "Complete", owner: "David Wilson" },
  ],
  milestones: [
    { name: "Design review", detail: "Website Redesign", status: "Due this week" },
    { name: "Beta release", detail: "Mobile Application", status: "Due next week" },
    { name: "Data mapping", detail: "CRM Integration", status: "Completed" },
  ],
  team: [
    { name: "Chris Anderson", detail: "chris@acme.demo", status: "12 assigned tasks" },
    { name: "Jordan Lee", detail: "jordan@acme.demo", status: "8 assigned tasks" },
  ],
  notifications: [
    { name: "Project update", detail: "Mobile Application testing is in progress.", status: "2 hours ago" },
    { name: "Task assigned", detail: "Review the updated project requirements.", status: "Yesterday" },
  ],
};

const pageMeta: Record<PageKind, { title: string; description: string; eyebrow: string; icon: typeof FolderKanban }> = {
  projects: { title: "Projects", description: "Coordinate your organization’s work and delivery progress.", eyebrow: "Organization workspace", icon: FolderKanban },
  teams: { title: "Teams", description: "Organize people into focused teams for better collaboration.", eyebrow: "Organization workspace", icon: Users },
  members: { title: "Members", description: "Manage people and roles in your organization.", eyebrow: "Organization workspace", icon: Users },
  tasks: { title: "Tasks", description: "Track assigned work across the projects you manage.", eyebrow: "Project management", icon: CheckSquare },
  milestones: { title: "Milestones", description: "Keep important delivery checkpoints visible and on track.", eyebrow: "Project management", icon: Flag },
  team: { title: "Team", description: "See workload and activity for your project team.", eyebrow: "Project management", icon: Users },
  notifications: { title: "Notifications", description: "Stay up to date with changes across your workspace.", eyebrow: "My workspace", icon: Bell },
  settings: { title: "Settings", description: "Manage organization preferences and workspace defaults.", eyebrow: "Organization workspace", icon: Settings },
};

export function WorkspacePage({ kind }: { kind: PageKind }) {
  const meta = pageMeta[kind];
  const Icon = meta.icon;
  const [query, setQuery] = useState("");
  const [projectRecords, setProjectRecords] = useState<Array<Record<string, string>>>([]);
  const [projectError, setProjectError] = useState("");
  const [projectFormOpen, setProjectFormOpen] = useState(false);
  const [projectToDelete, setProjectToDelete] = useState<Record<string, string> | null>(null);
  const [deletionMessage, setDeletionMessage] = useState("");
  const createButtonRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const deleteButtonRef = useRef<HTMLButtonElement>(null);
  const filtered = useMemo(() => {
    const items = kind === "settings" ? [] : kind === "projects" ? projectRecords : records[kind];
    return items.filter((item) => Object.values(item).join(" ").toLowerCase().includes(query.toLowerCase()));
  }, [kind, query, projectRecords]);

  useEffect(() => {
    if (!projectFormOpen && !projectToDelete) return;
    dialogRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setProjectFormOpen(false);
        setProjectToDelete(null);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [projectFormOpen, projectToDelete]);

  useEffect(() => {
    if (kind !== "projects") return;
    fetch("/api/projects", { cache: "no-store" })
      .then(async (response) => {
        const body = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error((body as { error?: { message?: string } }).error?.message ?? "Unable to load projects.");
        const projects = ((body as { data?: Array<{ id: string; name: string; description?: string }> }).data ?? []);
        setProjectRecords(projects.map((project) => ({ id: project.id, name: project.name, detail: project.description || "No description provided", status: "Active", owner: "You" })));
      })
      .catch((error: unknown) => setProjectError(error instanceof Error ? error.message : "Unable to load projects."));
  }, [kind]);

  function addProject(values: ProjectFormValues, project?: { id: string; name: string; description: string }) {
    setProjectRecords((current) => [{ id: project?.id ?? "", name: project?.name ?? values.name.trim(), detail: project?.description || values.description.trim() || "No description provided", status: "Active", owner: "You" }, ...current]);
  }

  async function confirmDeleteProject() {
    if (!projectToDelete) return;
    const projectId = projectToDelete.id;
    if (!projectId) {
      setDeletionMessage("Unable to delete this project.");
      setProjectToDelete(null);
      return;
    }
    try {
      const response = await fetch(`/api/projects/${projectId}`, { method: "DELETE" });
      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error((body as { error?: { message?: string } }).error?.message ?? "Unable to delete this project.");
      }
      setProjectRecords((current) => current.filter((project) => project.id !== projectId));
      setDeletionMessage(`${projectToDelete.name} was deleted.`);
    } catch (error) {
      setDeletionMessage(error instanceof Error ? error.message : "Unable to delete this project.");
    } finally {
      setProjectToDelete(null);
    }
  }

  return <div className="space-y-8">
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-xs font-semibold uppercase tracking-widest text-indigo-600">{meta.eyebrow}</p><h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{meta.title}</h1><p className="mt-2 text-sm text-slate-500">{meta.description}</p></div><span className="w-fit rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-[11px] font-medium text-amber-700">Sample demonstration data</span></div>
    {deletionMessage && kind === "projects" && <p role="status" className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-800">{deletionMessage}</p>}
    {projectError && kind === "projects" && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">{projectError}</p>}
    {kind === "settings" ? <SettingsCard /> : <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="text-base font-bold text-slate-900">{meta.title} directory</h2><p className="mt-1 text-xs text-slate-500">{filtered.length} demonstration records</p></div><div className="flex flex-col gap-3 sm:flex-row"><label className="relative block w-full sm:w-64"><span className="sr-only">Search {meta.title}</span><Search size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={`Search ${meta.title.toLowerCase()}`} className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100" /></label>{kind === "projects" && <button ref={createButtonRef} type="button" onClick={() => setProjectFormOpen(true)} className="flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"><Plus size={17} />Create Project</button>}</div></div><div className="divide-y divide-slate-100">{filtered.map((item) => <article key={`${item.name}-${item.detail}`} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between"><div className="flex items-start gap-3"><div className="rounded-xl bg-indigo-50 p-2.5 text-indigo-600"><Icon size={18} /></div><div><h3 className="text-sm font-semibold text-slate-800">{item.name}</h3><p className="mt-1 text-xs text-slate-500">{item.detail}</p></div></div><div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 sm:text-right"><span className="rounded-full bg-slate-100 px-2.5 py-1">{item.status}</span>{item.owner && <span className="px-1 py-1">{item.owner}</span>}{item.organization && <span className="px-1 py-1">{item.organization}</span>}{kind === "projects" && <button ref={item === projectRecords[0] ? deleteButtonRef : undefined} type="button" aria-label={`Delete ${item.name}`} onClick={() => setProjectToDelete(item)} className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 font-semibold text-red-600 hover:bg-red-50"><Trash2 size={14} />Delete</button>}</div></article>)}{filtered.length === 0 && <p className="p-10 text-center text-sm text-slate-500">{kind === "projects" && projectRecords.length === 0 && !query ? "No projects have been created yet." : `No ${meta.title.toLowerCase()} match your search.`}</p>}</div></section>}
    {kind === "projects" && projectFormOpen && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setProjectFormOpen(false); }}><div ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="create-project-title" className="max-h-[90vh] w-full max-w-2xl overflow-y-auto outline-none"><div className="relative"><button type="button" aria-label="Close create project dialog" onClick={() => { setProjectFormOpen(false); createButtonRef.current?.focus(); }} className="absolute right-5 top-5 z-10 rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X size={18} /></button><ProjectForm onSuccess={addProject} onCancel={() => { setProjectFormOpen(false); createButtonRef.current?.focus(); }} /></div></div></div>}
    {kind === "projects" && projectToDelete && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setProjectToDelete(null); }}><div ref={dialogRef} tabIndex={-1} role="alertdialog" aria-modal="true" aria-labelledby="delete-project-title" aria-describedby="delete-project-description" className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl outline-none"><h2 id="delete-project-title" className="text-lg font-bold text-slate-900">Delete project?</h2><p id="delete-project-description" className="mt-2 text-sm text-slate-600">Are you sure you want to delete <strong>{projectToDelete.name}</strong>? This removes it from the local demonstration list.</p><div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end"><button type="button" onClick={() => { setProjectToDelete(null); deleteButtonRef.current?.focus(); }} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50">Cancel</button><button type="button" onClick={confirmDeleteProject} className="rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700">Delete</button></div></div></div>}
  </div>;
}

function SettingsCard() {
  return <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"><h2 className="text-base font-bold text-slate-900">Workspace preferences</h2><p className="mt-1 text-sm text-slate-500">Demonstration settings for the Acme Corporation workspace.</p><div className="mt-6 space-y-4"><label className="block text-sm font-medium text-slate-700">Workspace name<input defaultValue="Acme Corporation" className="mt-2 block w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100" /></label><label className="flex items-center gap-3 text-sm text-slate-700"><input type="checkbox" defaultChecked className="h-4 w-4 accent-indigo-600" /> Send weekly workspace activity summaries</label><button type="button" className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700">Save preferences</button></div></section>;
}
