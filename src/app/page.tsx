import { TaskListView } from "@/components/task-list-view";
import { listTasks, listTags, searchTasks } from "@/lib/dal";

export const dynamic = "force-dynamic";

export default async function Home(props: { searchParams: Promise<{ view?: string; q?: string }> }) {
  const searchParams = await props.searchParams;
  const view = searchParams.view || "tasks";
  const q = searchParams.q?.trim() || "";

  const activeTasks = listTasks({ includeArchived: false, sortBy: "created_at", sortDir: "desc" });
  const archivedTasks = listTasks({ includeArchived: true, sortBy: "created_at", sortDir: "desc" })
    .filter((t) => t.archived_at !== null);
  const tags = listTags();

  const searchResults = q ? searchTasks(q) : null;

  return (
    <TaskListView
      activeTasks={activeTasks}
      archivedTasks={archivedTasks}
      allTags={tags}
      activeView={view}
      searchResults={searchResults}
      searchQuery={q || undefined}
    />
  );
}
