import { TasksScreen } from "@/features/tasks/tasks-screen";

export default async function MemberTaskEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <TasksScreen taskId={id} editPath="/member/tasks" />;
}
