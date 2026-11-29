import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { ProjectForm } from "@/features/projects/project-form";

export default function NewProjectPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">

      <Link
        href="/manager/dashboard"
        className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-indigo-600"
      >
        <ArrowLeft size={16} />
        Back to dashboard
      </Link>

      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-indigo-600">
          Project management
        </p>

        <h1 className="mt-2 text-2xl font-bold text-slate-900">
          New project
        </h1>

        <p className="mt-2 text-sm text-slate-500">
          Demonstration of reusable forms and schema validation.
        </p>
      </div>

      <ProjectForm />

    </div>
  );
}
