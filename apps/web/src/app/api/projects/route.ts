import { callApi } from "@/lib/api/server";

export async function GET(): Promise<Response> {
  const response = await callApi("/projects");
  return new Response(response.body, { status: response.status, headers: { "Content-Type": response.headers.get("content-type") ?? "application/json" } });
}

export async function POST(request: Request): Promise<Response> {
  const response = await callApi("/projects", { method: "POST", headers: { "Content-Type": "application/json" }, body: await request.text() });
  return new Response(response.body, { status: response.status, headers: { "Content-Type": response.headers.get("content-type") ?? "application/json" } });
}
