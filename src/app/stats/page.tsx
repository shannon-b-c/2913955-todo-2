import { StatsView } from "@/components/stats-view";
import { getStats, listTasks } from "@/lib/dal";

export const dynamic = "force-dynamic";

export default function StatsPage() {
  const stats = getStats();
  const activeTasks = listTasks({ includeArchived: false });
  const archivedTasks = listTasks({ includeArchived: true }).filter((t) => t.archived_at !== null);

  return <StatsView stats={stats} taskCount={activeTasks.length} archivedCount={archivedTasks.length} />;
}
