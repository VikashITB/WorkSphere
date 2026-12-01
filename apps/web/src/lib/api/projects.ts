export interface Project {
  id: string;
  name: string;
  description: string;
}

export async function createProject(input: { name: string; description: string }): Promise<Project> {
  const response = await fetch("/api/projects", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = body.error as { message?: string } | undefined;
    throw new Error(error?.message ?? "Unable to create the project.");
  }
  return body.data as Project;
}
