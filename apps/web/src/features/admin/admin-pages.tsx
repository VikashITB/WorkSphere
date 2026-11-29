"use client";

import { Search, SlidersHorizontal } from "lucide-react";
import { useMemo, useState } from "react";

type Status = "Active" | "Invited" | "Suspended" | "Archived";

interface Organization {
  name: string;
  type: string;
  status: Status;
  members: number;
  projects: number;
}

interface DirectoryUser {
  name: string;
  email: string;
  role: string;
  organization: string;
  status: Status;
}

const organizations: Organization[] = [
  { name: "Acme Corporation", type: "Enterprise workspace", status: "Active", members: 84, projects: 18 },
  { name: "Nova Technologies", type: "Technology workspace", status: "Active", members: 42, projects: 11 },
  { name: "Bright Labs", type: "Product workspace", status: "Active", members: 27, projects: 7 },
  { name: "Northstar Studio", type: "Design workspace", status: "Invited", members: 9, projects: 2 },
];

const users: DirectoryUser[] = [
  { name: "Sarah Johnson", email: "sarah@acme.demo", role: "Organization Owner", organization: "Acme Corporation", status: "Active" },
  { name: "David Wilson", email: "david@acme.demo", role: "Project Manager", organization: "Acme Corporation", status: "Active" },
  { name: "Maya Patel", email: "maya@nova.demo", role: "Organization Owner", organization: "Nova Technologies", status: "Active" },
  { name: "Chris Anderson", email: "chris@acme.demo", role: "Team Member", organization: "Acme Corporation", status: "Invited" },
];

function StatusPill({ status }: { status: Status }) {
  const styles: Record<Status, string> = {
    Active: "bg-emerald-50 text-emerald-700",
    Invited: "bg-amber-50 text-amber-700",
    Suspended: "bg-red-50 text-red-700",
    Archived: "bg-slate-100 text-slate-600",
  };
  return <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${styles[status]}`}>{status}</span>;
}

function PageHeader({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
    <div><p className="text-xs font-semibold uppercase tracking-widest text-indigo-600">{eyebrow}</p><h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{title}</h1><p className="mt-2 text-sm text-slate-500">{description}</p></div>
    <span className="w-fit rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-[11px] font-medium text-amber-700">Sample demonstration data</span>
  </div>;
}

function SearchBox({ value, onChange, label }: { value: string; onChange: (value: string) => void; label: string }) {
  return <label className="relative block w-full sm:max-w-sm"><span className="sr-only">{label}</span><Search size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={value} onChange={(event) => onChange(event.target.value)} placeholder={label} className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100" /></label>;
}

export function OrganizationsPage() {
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => organizations.filter((org) => `${org.name} ${org.type} ${org.status}`.toLowerCase().includes(query.toLowerCase())), [query]);
  return <div className="space-y-8"><PageHeader eyebrow="Platform administration" title="Organizations" description="Manage workspaces and monitor organization activity across WorkSphere." /><section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="text-base font-bold text-slate-900">Organization directory</h2><p className="mt-1 text-xs text-slate-500">{filtered.length} of {organizations.length} demo organizations</p></div><div className="flex gap-2"><SearchBox value={query} onChange={setQuery} label="Search organizations" /><button type="button" aria-label="Filter organizations" className="rounded-xl border border-slate-200 p-2.5 text-slate-500 hover:bg-slate-50"><SlidersHorizontal size={17} /></button></div></div><div className="overflow-x-auto"><table className="w-full min-w-[680px] text-left text-sm"><thead className="bg-slate-50 text-xs text-slate-500"><tr>{["Organization", "Type", "Status", "Members", "Projects"].map((heading) => <th key={heading} scope="col" className="px-5 py-3 font-semibold">{heading}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{filtered.map((org) => <tr key={org.name} className="hover:bg-slate-50"><th scope="row" className="px-5 py-4 font-semibold text-slate-800">{org.name}</th><td className="px-5 py-4 text-slate-500">{org.type}</td><td className="px-5 py-4"><StatusPill status={org.status} /></td><td className="px-5 py-4 text-slate-600">{org.members}</td><td className="px-5 py-4 text-slate-600">{org.projects}</td></tr>)}</tbody></table>{filtered.length === 0 && <p className="p-10 text-center text-sm text-slate-500">No organizations match your search.</p>}</div></section></div>;
}

export function UserDirectoryPage() {
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => users.filter((user) => `${user.name} ${user.email} ${user.role} ${user.organization} ${user.status}`.toLowerCase().includes(query.toLowerCase())), [query]);
  return <div className="space-y-8"><PageHeader eyebrow="Platform administration" title="User Directory" description="View people across every WorkSphere organization and their access status." /><section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="text-base font-bold text-slate-900">Platform users</h2><p className="mt-1 text-xs text-slate-500">{filtered.length} of {users.length} demo users</p></div><SearchBox value={query} onChange={setQuery} label="Search users" /></div><div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead className="bg-slate-50 text-xs text-slate-500"><tr>{["Name", "Role", "Organization", "Status"].map((heading) => <th key={heading} scope="col" className="px-5 py-3 font-semibold">{heading}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{filtered.map((user) => <tr key={user.email} className="hover:bg-slate-50"><th scope="row" className="px-5 py-4"><p className="font-semibold text-slate-800">{user.name}</p><p className="mt-1 text-xs font-normal text-slate-500">{user.email}</p></th><td className="px-5 py-4 text-slate-600">{user.role}</td><td className="px-5 py-4 text-slate-600">{user.organization}</td><td className="px-5 py-4"><StatusPill status={user.status} /></td></tr>)}</tbody></table>{filtered.length === 0 && <p className="p-10 text-center text-sm text-slate-500">No users match your search.</p>}</div></section></div>;
}

export function AdminPlaceholderPage({ title, description }: { title: string; description: string }) {
  return <div className="space-y-8"><PageHeader eyebrow="Platform administration" title={title} description={description} /><section className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm sm:p-12"><div className="mx-auto max-w-lg"><h2 className="text-base font-bold text-slate-900">{title} workspace</h2><p className="mt-2 text-sm leading-6 text-slate-500">This demonstration view is ready for the next platform integration. No live data is connected in this environment.</p></div></section></div>;
}
