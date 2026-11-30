import { TasksScreen } from "@/features/tasks/tasks-screen";

export default async function ManagerTaskEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <TasksScreen taskId={id} editPath="/manager/tasks" />;
}
