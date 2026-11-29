"use client";

import { Search, Users, FolderKanban, CheckSquare, Bell, Settings, Flag } from "lucide-react";
import { useMemo, useState } from "react";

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
  const filtered = useMemo(() => {
    const items = kind === "settings" ? [] : records[kind];
    return items.filter((item) => Object.values(item).join(" ").toLowerCase().includes(query.toLowerCase()));
  }, [kind, query]);

  return <div className="space-y-8">
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-xs font-semibold uppercase tracking-widest text-indigo-600">{meta.eyebrow}</p><h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{meta.title}</h1><p className="mt-2 text-sm text-slate-500">{meta.description}</p></div><span className="w-fit rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-[11px] font-medium text-amber-700">Sample demonstration data</span></div>
    {kind === "settings" ? <SettingsCard /> : <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="text-base font-bold text-slate-900">{meta.title} directory</h2><p className="mt-1 text-xs text-slate-500">{filtered.length} demonstration records</p></div><label className="relative block w-full sm:max-w-sm"><span className="sr-only">Search {meta.title}</span><Search size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={`Search ${meta.title.toLowerCase()}`} className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100" /></label></div><div className="divide-y divide-slate-100">{filtered.map((item) => <article key={`${item.name}-${item.detail}`} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between"><div className="flex items-start gap-3"><div className="rounded-xl bg-indigo-50 p-2.5 text-indigo-600"><Icon size={18} /></div><div><h3 className="text-sm font-semibold text-slate-800">{item.name}</h3><p className="mt-1 text-xs text-slate-500">{item.detail}</p></div></div><div className="flex flex-wrap gap-2 text-xs text-slate-500 sm:text-right"><span className="rounded-full bg-slate-100 px-2.5 py-1">{item.status}</span>{item.owner && <span className="px-1 py-1">{item.owner}</span>}{item.organization && <span className="px-1 py-1">{item.organization}</span>}</div></article>)}{filtered.length === 0 && <p className="p-10 text-center text-sm text-slate-500">No {meta.title.toLowerCase()} match your search.</p>}</div></section>}
  </div>;
}

function SettingsCard() {
  return <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"><h2 className="text-base font-bold text-slate-900">Workspace preferences</h2><p className="mt-1 text-sm text-slate-500">Demonstration settings for the Acme Corporation workspace.</p><div className="mt-6 space-y-4"><label className="block text-sm font-medium text-slate-700">Workspace name<input defaultValue="Acme Corporation" className="mt-2 block w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100" /></label><label className="flex items-center gap-3 text-sm text-slate-700"><input type="checkbox" defaultChecked className="h-4 w-4 accent-indigo-600" /> Send weekly workspace activity summaries</label><button type="button" className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700">Save preferences</button></div></section>;
}
