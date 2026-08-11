import { KanbanBoard } from "@/components/kanban-board";
import { listTasks } from "@/lib/dal";

export const dynamic = "force-dynamic";

export default function BoardPage() {
  const activeTasks = listTasks({ includeArchived: false, sortBy: "created_at", sortDir: "desc" });
  const archivedTasks = listTasks({ includeArchived: true }).filter((t) => t.archived_at !== null);

  return (
    <KanbanBoard
      tasks={activeTasks}
      activeTasks={activeTasks}
      archivedTasks={archivedTasks}
    />
  );
}
