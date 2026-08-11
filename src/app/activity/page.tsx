import { ActivityView } from "@/components/activity-view";
import { getActivityLog, listTasks } from "@/lib/dal";

export const dynamic = "force-dynamic";

export default function ActivityPage() {
  const log = getActivityLog(200);
  const activeTasks = listTasks({ includeArchived: false });
  const archivedTasks = listTasks({ includeArchived: true }).filter((t) => t.archived_at !== null);

  return <ActivityView entries={log} taskCount={activeTasks.length} archivedCount={archivedTasks.length} />;
}
