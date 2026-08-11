import { AppearanceSettings } from "@/components/appearance-settings";
import { listTasks } from "@/lib/dal";

export const dynamic = "force-dynamic";

export default function SettingsPage() {
  const activeTasks = listTasks({ includeArchived: false, sortBy: "created_at", sortDir: "desc" });
  const archivedTasks = listTasks({ includeArchived: true }).filter((t) => t.archived_at !== null);

  return (
    <AppearanceSettings
      activeTasks={activeTasks}
      archivedTasks={archivedTasks}
    />
  );
}
