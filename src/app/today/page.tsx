import { TodayView } from "@/components/today-view";
import { listTasks } from "@/lib/dal";

export const dynamic = "force-dynamic";

export default function TodayPage() {
  const activeTasks = listTasks({ includeArchived: false, sortBy: "due_date", sortDir: "asc" });
  const archivedTasks = listTasks({ includeArchived: true }).filter((t) => t.archived_at !== null);

  const today = new Date().toISOString().split("T")[0];

  const overdueTasks = activeTasks.filter(
    (t) => t.due_date && t.due_date < today && t.status !== "Complete"
  );
  const dueToday = activeTasks.filter(
    (t) => t.due_date === today && t.status !== "Complete"
  );
  // In-progress tasks not already in overdue/dueToday
  const dueSet = new Set([...overdueTasks, ...dueToday].map((t) => t.id));
  const inProgress = activeTasks.filter(
    (t) => t.status === "InProgress" && !dueSet.has(t.id)
  );

  return (
    <TodayView
      overdueTasks={overdueTasks}
      dueToday={dueToday}
      inProgress={inProgress}
      activeTasks={activeTasks}
      archivedTasks={archivedTasks}
    />
  );
}
