import { Sidebar } from "./sidebar";
import type { ActivityEntry } from "@/lib/dal";

interface ActivityViewProps {
  entries: ActivityEntry[];
  taskCount: number;
  archivedCount: number;
}

const ACTION_LABELS: Record<string, string> = {
  created: "Created task",
  edited: "Edited",
  status_changed: "Status changed",
  archived: "Archived task",
  unarchived: "Unarchived task",
  dependency_added: "Added dependency",
  dependency_removed: "Removed dependency",
};

const ACTION_COLORS: Record<string, string> = {
  created: "text-green-600 dark:text-green-400",
  edited: "text-primary",
  status_changed: "text-blue-600 dark:text-blue-400",
  archived: "text-muted-foreground",
  unarchived: "text-muted-foreground",
  dependency_added: "text-amber-600 dark:text-amber-400",
  dependency_removed: "text-amber-600 dark:text-amber-400",
};

function formatTimestamp(dateStr: string) {
  const date = new Date(dateStr + "Z");
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function ActivityView({ entries, taskCount, archivedCount }: ActivityViewProps) {
  return (
    <div className="flex min-h-screen">
      <Sidebar activeView="activity" taskCount={taskCount} archivedCount={archivedCount} />

      <main className="flex-1 p-6 max-w-3xl">
        <h2 className="text-xl font-semibold mb-1">Activity</h2>
        <p className="text-sm text-muted-foreground mb-6">{entries.length} recent events</p>

        {entries.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" className="text-muted-foreground/40 mb-4"><path d="M12 8v4l3 3"/><circle cx="12" cy="12" r="10"/></svg>
            <p className="text-muted-foreground">No activity yet. Create a task to get started!</p>
          </div>
        ) : (
          <div className="space-y-0">
            {entries.map((entry) => (
              <div key={entry.id} className="flex items-start gap-3 py-3 border-b border-border/50 last:border-0">
                <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                  entry.action === "created" ? "bg-green-500"
                    : entry.action === "status_changed" ? "bg-blue-500"
                    : entry.action === "archived" || entry.action === "unarchived" ? "bg-muted-foreground"
                    : "bg-primary"
                }`} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className={`text-xs font-medium ${ACTION_COLORS[entry.action] || "text-foreground"}`}>
                      {ACTION_LABELS[entry.action] || entry.action}
                    </span>
                    <span className="text-xs text-muted-foreground truncate">{entry.task_title || `Task #${entry.task_id}`}</span>
                  </div>
                  {entry.field && (
                    <p className="text-xs text-muted-foreground mt-0.5">
                      <span className="font-medium">{entry.field}</span>
                      {entry.old_value && <span className="line-through opacity-50 ml-1">{entry.old_value}</span>}
                      {entry.new_value && <span className="ml-1">→ {entry.new_value}</span>}
                    </p>
                  )}
                </div>
                <span className="text-[10px] text-muted-foreground shrink-0">{formatTimestamp(entry.created_at)}</span>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
