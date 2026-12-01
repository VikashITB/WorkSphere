import "server-only";

import { getSession } from "@/lib/auth/session";

export function apiUrl(path: string): string {
  return `${process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1"}${path}`;
}

export async function callApi(path: string, init?: RequestInit): Promise<Response> {
  const session = await getSession();
  if (!session?.accessToken) return new Response(JSON.stringify({ error: { message: "Authentication is required." } }), { status: 401, headers: { "Content-Type": "application/json" } });
  return fetch(apiUrl(path), {
    ...init,
    headers: { Authorization: `Bearer ${session.accessToken}`, ...(init?.headers ?? {}) },
    cache: "no-store",
  });
}
