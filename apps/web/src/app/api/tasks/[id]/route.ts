import { callApi } from "@/lib/api/server";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }): Promise<Response> {
  const { id } = await params;
  const response = await callApi(`/tasks/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: await request.text() });
  return new Response(response.body, { status: response.status, headers: { "Content-Type": response.headers.get("content-type") ?? "application/json" } });
}
