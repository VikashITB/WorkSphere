import {
  Activity,
  Building2,
  CheckCircle2,
  Clock3,
  FolderKanban,
  Users,
  type LucideIcon,
} from "lucide-react";

import type { WorkspaceRole } from "@/types/workspace";

interface Stat {
  label: string;
  value: string;
  detail: string;
  icon: LucideIcon;
}

interface Project {
  name: string;
  category: string;
  progress: number;
  status: string;
  color: string;
}

interface ActivityItem {
  title: string;
  description: string;
  time: string;
}

interface DashboardData {
  heading: string;
  description: string;
  stats: Stat[];
  projectHeading: string;
  projects: Project[];
  activity: ActivityItem[];
}

const dashboardData: Record<WorkspaceRole, DashboardData> = {
  platform_admin: {
    heading: "Platform overview",
    description: "Monitor organizations, users and platform activity.",
    projectHeading: "Active workspaces",
    stats: [
      { label: "Organizations", value: "24", detail: "+3 this month", icon: Building2 },
      { label: "Total users", value: "386", detail: "Across all workspaces", icon: Users },
      { label: "Active projects", value: "68", detail: "Across the platform", icon: FolderKanban },
      { label: "Pending invitations", value: "12", detail: "Awaiting acceptance", icon: Clock3 },
    ],
    projects: [
      { name: "Acme Corporation", category: "Enterprise workspace", progress: 82, status: "Active", color: "bg-indigo-500" },
      { name: "Nova Technologies", category: "Technology workspace", progress: 65, status: "Active", color: "bg-violet-500" },
      { name: "Bright Labs", category: "Product workspace", progress: 45, status: "Review", color: "bg-amber-500" },
    ],
    activity: [
      { title: "New organization registered", description: "Nova Technologies joined the platform.", time: "12 minutes ago" },
      { title: "Invitation activity", description: "8 invitations were sent today.", time: "1 hour ago" },
      { title: "Platform update", description: "Workspace settings were updated.", time: "3 hours ago" },
    ],
  },

  organization_owner: {
    heading: "Organization overview",
    description: "A clear view of your organization's projects and people.",
    projectHeading: "Organization projects",
    stats: [
      { label: "Active projects", value: "12", detail: "Across your organization", icon: FolderKanban },
      { label: "Team members", value: "48", detail: "Across all teams", icon: Users },
      { label: "Completed tasks", value: "284", detail: "This month", icon: CheckCircle2 },
      { label: "Overdue tasks", value: "7", detail: "Need attention", icon: Clock3 },
    ],
    projects: [
      { name: "Website Redesign", category: "Product & Design", progress: 78, status: "On track", color: "bg-indigo-500" },
      { name: "Mobile Application", category: "Engineering", progress: 56, status: "On track", color: "bg-violet-500" },
      { name: "CRM Integration", category: "Operations", progress: 34, status: "At risk", color: "bg-amber-500" },
    ],
    activity: [
      { title: "New team member added", description: "A new member joined the Engineering team.", time: "20 minutes ago" },
      { title: "Project milestone completed", description: "Website wireframes were approved.", time: "2 hours ago" },
      { title: "Task completed", description: "The project documentation was submitted.", time: "4 hours ago" },
    ],
  },

  project_manager: {
    heading: "Project management",
    description: "Track delivery, manage workload and keep projects moving.",
    projectHeading: "Projects I'm managing",
    stats: [
      { label: "My projects", value: "8", detail: "Currently assigned", icon: FolderKanban },
      { label: "Tasks in progress", value: "34", detail: "Across my projects", icon: Activity },
      { label: "Completed tasks", value: "67", detail: "This month", icon: CheckCircle2 },
      { label: "At-risk items", value: "3", detail: "Require attention", icon: Clock3 },
    ],
    projects: [
      { name: "Website Redesign", category: "Product & Design", progress: 78, status: "On track", color: "bg-indigo-500" },
      { name: "Mobile Application", category: "Engineering", progress: 56, status: "On track", color: "bg-violet-500" },
      { name: "CRM Integration", category: "Operations", progress: 34, status: "At risk", color: "bg-amber-500" },
    ],
    activity: [
      { title: "Task assigned", description: "A new development task was assigned.", time: "15 minutes ago" },
      { title: "Status updated", description: "Mobile application testing is in progress.", time: "1 hour ago" },
      { title: "Milestone approaching", description: "The design review is due this week.", time: "Yesterday" },
    ],
  },

  team_member: {
    heading: "My workspace",
    description: "Your tasks, projects and recent team activity.",
    projectHeading: "My assigned projects",
    stats: [
      { label: "Assigned tasks", value: "12", detail: "Across your projects", icon: FolderKanban },
      { label: "Due this week", value: "5", detail: "Upcoming deadlines", icon: Clock3 },
      { label: "Completed tasks", value: "18", detail: "This month", icon: CheckCircle2 },
      { label: "Active projects", value: "4", detail: "You're contributing to", icon: Users },
    ],
    projects: [
      { name: "Website Redesign", category: "UI implementation", progress: 78, status: "In progress", color: "bg-indigo-500" },
      { name: "Mobile Application", category: "Frontend development", progress: 56, status: "In progress", color: "bg-violet-500" },
      { name: "CRM Integration", category: "Documentation", progress: 34, status: "Upcoming", color: "bg-amber-500" },
    ],
    activity: [
      { title: "Task assigned to you", description: "Review the updated project requirements.", time: "25 minutes ago" },
      { title: "Comment received", description: "Your project manager left feedback.", time: "2 hours ago" },
      { title: "Task completed", description: "Your previous task was marked complete.", time: "Yesterday" },
    ],
  },
};

export function DashboardOverview({ role }: { role: WorkspaceRole }) {
  const data = dashboardData[role];

  return (
    <div className="space-y-8">

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-indigo-600">
            Workspace dashboard
          </p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            {data.heading}
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            {data.description}
          </p>
        </div>

        <span className="w-fit rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-[11px] font-medium text-amber-700">
          Sample demonstration data
        </span>
      </div>

      <section
        aria-label="Workspace statistics"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {data.stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <article
              key={stat.label}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-500">
                  {stat.label}
                </p>
                <div className="rounded-xl bg-indigo-50 p-2.5 text-indigo-600">
                  <Icon size={19} />
                </div>
              </div>

              <p className="mt-5 text-3xl font-bold tracking-tight text-slate-900">
                {stat.value}
              </p>

              <p className="mt-2 text-xs text-slate-500">
                {stat.detail}
              </p>
            </article>
          );
        })}
      </section>

      <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-2 sm:p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {data.projectHeading}
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                An overview of current delivery progress
              </p>
            </div>
            <FolderKanban size={20} className="text-slate-400" />
          </div>

          <div className="mt-6 space-y-6">
            {data.projects.map((project) => (
              <article key={project.name}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-800">
                      {project.name}
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      {project.category}
                    </p>
                  </div>

                  <div className="text-right">
                    <span className="text-sm font-semibold text-slate-800">
                      {project.progress}%
                    </span>
                    <p className="mt-1 text-[11px] text-slate-500">
                      {project.status}
                    </p>
                  </div>
                </div>

                <div
                  className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100"
                  role="progressbar"
                  aria-label={`${project.name} completion`}
                  aria-valuenow={project.progress}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div
                    className={`h-full rounded-full ${project.color}`}
                    style={{ width: `${project.progress}%` }}
                  />
                </div>
              </article>
            ))}
          </div>
        </div>

        <aside
          aria-label="Recent activity"
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
        >
          <div className="flex items-center gap-2">
            <Activity size={19} className="text-indigo-600" />
            <h2 className="text-base font-bold text-slate-900">
              Recent activity
            </h2>
          </div>

          <div className="mt-6 space-y-6">
            {data.activity.map((item, index) => (
              <article key={`${item.title}-${index}`} className="flex gap-3">
                <div className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-indigo-500" />
                <div>
                  <h3 className="text-xs font-semibold text-slate-800">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    {item.description}
                  </p>
                  <p className="mt-2 text-[10px] text-slate-400">
                    {item.time}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </aside>

      </section>
    </div>
  );
}
