import "server-only";

import { getSession, createSession } from "@/lib/auth/session";

export function apiUrl(path: string): string {
  return `${process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1"}${path}`;
}

export async function callApi(path: string, init?: RequestInit): Promise<Response> {
  const session = await getSession();
  if (!session?.accessToken) return new Response(JSON.stringify({ error: { message: "Authentication is required." } }), { status: 401, headers: { "Content-Type": "application/json" } });

  const send = (accessToken: string) => fetch(apiUrl(path), {
    ...init,
    headers: { Authorization: `Bearer ${accessToken}`, ...(init?.headers ?? {}) },
    cache: "no-store",
  });

  let response = await send(session.accessToken);
  if (response.status !== 401 || !session.refreshToken) return response;

  const refreshResponse = await fetch(apiUrl("/auth/refresh"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refreshToken: session.refreshToken }),
    cache: "no-store",
  });
  if (!refreshResponse.ok) return response;

  const rotated = await refreshResponse.json() as { accessToken?: string; refreshToken?: string };
  if (!rotated.accessToken || !rotated.refreshToken) return response;
  await createSession({
    userId: session.userId,
    role: session.role,
    organizationId: session.organizationId,
    accessToken: rotated.accessToken,
    refreshToken: rotated.refreshToken,
  });
  response = await send(rotated.accessToken);
  return response;
}
