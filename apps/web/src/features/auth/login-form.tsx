"use client";

import { useActionState } from "react";
import { Loader2, ShieldCheck } from "lucide-react";
import { login } from "./actions";

const initialState = { error: null as string | null };

export function LoginForm() {
  const [state, formAction, pending] = useActionState(login, initialState);
  return <form action={formAction} className="space-y-6">
    <div><label htmlFor="email" className="mb-2 block text-sm font-semibold text-slate-700">Email address</label><input id="email" name="email" type="email" required autoComplete="email" className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100" /></div>
    <div><label htmlFor="password" className="mb-2 block text-sm font-semibold text-slate-700">Password</label><input id="password" name="password" type="password" required autoComplete="current-password" className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100" /></div>
    {state.error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{state.error}</p>}
    <button type="submit" disabled={pending} className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60">{pending ? <><Loader2 size={17} className="animate-spin" />Signing in...</> : "Sign in"}</button>
  </form>;
}

export default function LoginFormSection() {
  return <div className="mx-auto max-w-md"><div className="mb-8 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-lg shadow-indigo-200"><ShieldCheck size={28} /></div><h1 className="text-3xl font-bold tracking-tight text-slate-900">Welcome to WorkSphere</h1><p className="mt-2 text-sm leading-6 text-slate-500">Sign in with your WorkSphere account.</p><div className="mt-7"><LoginForm /></div></div>;
}
