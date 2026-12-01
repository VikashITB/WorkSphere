import { callApi } from "@/lib/api/server";

export async function GET(): Promise<Response> {
  const response = await callApi("/tasks");
  return new Response(response.body, { status: response.status, headers: { "Content-Type": response.headers.get("content-type") ?? "application/json" } });
}
