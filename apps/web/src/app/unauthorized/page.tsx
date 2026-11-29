import Link from "next/link";
import { ShieldAlert } from "lucide-react";

export default function UnauthorizedPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f7f8fc] px-5">
      <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-600">
          <ShieldAlert size={28} />
        </div>

        <h1 className="mt-5 text-2xl font-bold text-slate-900">
          Access denied
        </h1>

        <p className="mt-3 text-sm leading-6 text-slate-500">
          You do not have permission to access this workspace.
          Please contact your administrator if you believe this is an error.
        </p>

        <Link
          href="/login"
          className="mt-7 inline-flex rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Return to login
        </Link>
      </div>
    </main>
  );
}
