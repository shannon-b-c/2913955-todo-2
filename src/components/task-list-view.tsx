"use client";

import { useState, useCallback } from "react";
import { Sidebar } from "./sidebar";
import { TaskRow } from "./task-row";
import { TaskForm } from "./task-form";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import type { Task, SortField, SortDir, Tag, SearchResult } from "@/lib/dal";

interface TaskListViewProps {
  activeTasks: Task[];
  archivedTasks: Task[];
  allTags: Tag[];
  activeView: string;
  searchResults?: SearchResult[] | null;
  searchQuery?: string;
}

const SORT_LABELS: { value: SortField; label: string }[] = [
  { value: "created_at", label: "Newest" },
  { value: "due_date", label: "Due date" },
  { value: "topic", label: "Topic" },
  { value: "status", label: "Status" },
  { value: "priority", label: "Priority" },
];

export function TaskListView({ activeTasks, archivedTasks, allTags, activeView, searchResults, searchQuery }: TaskListViewProps) {
  const isArchived = activeView === "archived";
  const isSearching = !!searchQuery && !!searchResults;
  const [createOpen, setCreateOpen] = useState(false);
  const [sortBy, setSortBy] = useState<SortField>("created_at");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [filterTagIds, setFilterTagIds] = useState<number[]>([]);

  const tasks = isArchived ? archivedTasks : activeTasks;

  // Client-side filter by tags (intersection)
  let filtered = tasks;
  if (filterTagIds.length > 0) {
    filtered = tasks.filter((t) =>
      filterTagIds.every((tid) => t.tags?.some((tag) => tag.id === tid))
    );
  }

  // Client-side sort
  const sortedTasks = [...filtered].sort((a, b) => {
    // Priority sort: NULLs last
    if (sortBy === "priority") {
      const aP = a.priority ?? 999;
      const bP = b.priority ?? 999;
      const cmp = aP - bP;
      return sortDir === "asc" ? cmp : -cmp;
    }
    let cmp = 0;
    const aVal = (a as any)[sortBy] ?? "";
    const bVal = (b as any)[sortBy] ?? "";
    if (aVal < bVal) cmp = -1;
    if (aVal > bVal) cmp = 1;
    return sortDir === "asc" ? cmp : -cmp;
  });

  function toggleTagFilter(tagId: number) {
    setFilterTagIds((prev) =>
      prev.includes(tagId) ? prev.filter((id) => id !== tagId) : [...prev, tagId]
    );
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar activeView={activeView} taskCount={activeTasks.length} archivedCount={archivedTasks.length} />

      <main className="flex-1 p-6 max-w-4xl">
        {/* Search bar */}
        <form action="/" method="GET" className="mb-6">
          <div className="relative">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
            <Input
              name="q"
              placeholder="Search tasks..."
              defaultValue={searchQuery ?? ""}
              className="pl-9"
            />
            {searchQuery && (
              <a href="/" className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground hover:text-foreground">
                Clear
              </a>
            )}
          </div>
        </form>

        {isSearching ? (
          /* Search results */
          <div>
            <h2 className="text-xl font-semibold mb-1">Search results</h2>
            <p className="text-sm text-muted-foreground mb-4">
              {searchResults!.length} result{searchResults!.length !== 1 ? "s" : ""} for &ldquo;{searchQuery}&rdquo;
            </p>
            {searchResults!.length === 0 ? (
              <p className="text-muted-foreground text-sm py-10 text-center">No tasks match your search.</p>
            ) : (
              <div className="space-y-1">
                {searchResults!.map((r) => (
                  <TaskRow key={r.task.id} task={r.task} snippetTitle={r.snippet_title} snippetDesc={r.snippet_desc} />
                ))}
              </div>
            )}
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-xl font-semibold">{isArchived ? "Archived" : "Tasks"}</h2>
                <p className="text-sm text-muted-foreground">
                  {sortedTasks.length} {isArchived ? "archived" : "active"} task{sortedTasks.length !== 1 ? "s" : ""}
                </p>
              </div>
              {!isArchived && (
                <Button onClick={() => setCreateOpen(true)} size="sm">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mr-1"><path d="M5 12h14"/><path d="M12 5v14"/></svg>
                  Add task
                </Button>
              )}
            </div>

            {/* Tag filters */}
            {allTags.length > 0 && !isArchived && (
              <div className="flex items-center gap-2 mb-3 flex-wrap">
                <span className="text-xs text-muted-foreground">Filter:</span>
                {allTags.map((tag) => (
                  <button
                    key={tag.id}
                    onClick={() => toggleTagFilter(tag.id)}
                    className={`inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full transition-colors border ${
                      filterTagIds.includes(tag.id)
                        ? "border-current font-medium"
                        : "border-transparent opacity-60 hover:opacity-100"
                    }`}
                    style={{ color: tag.colour }}
                  >
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: tag.colour }} />
                    {tag.name}
                  </button>
                ))}
                {filterTagIds.length > 0 && (
                  <button onClick={() => setFilterTagIds([])} className="text-[11px] text-muted-foreground hover:text-foreground ml-1">
                    Clear
                  </button>
                )}
              </div>
            )}

            {/* Sort controls */}
            <div className="flex items-center gap-2 mb-4">
              <span className="text-xs text-muted-foreground">Sort by:</span>
              {SORT_LABELS.map((s) => (
                <button
                  key={s.value}
                  onClick={() => {
                    if (sortBy === s.value) setSortDir(sortDir === "asc" ? "desc" : "asc");
                    else { setSortBy(s.value); setSortDir("asc"); }
                  }}
                  className={`text-xs px-2 py-1 rounded-md transition-colors ${
                    sortBy === s.value ? "bg-primary/10 text-primary font-medium" : "text-muted-foreground hover:text-foreground hover:bg-accent"
                  }`}
                >
                  {s.label}{sortBy === s.value && <span className="ml-1">{sortDir === "asc" ? "↑" : "↓"}</span>}
                </button>
              ))}
            </div>

            {sortedTasks.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 text-center">
                <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" className="text-muted-foreground/40 mb-4"><rect width="8" height="4" x="8" y="2" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4"/><path d="M12 16h4"/><path d="M8 11h.01"/><path d="M8 16h.01"/></svg>
                <p className="text-muted-foreground">
                  {filterTagIds.length > 0 ? "No tasks match the selected tags." : isArchived ? "No archived tasks." : "No tasks yet. Create one to get started!"}
                </p>
                {!isArchived && filterTagIds.length === 0 && (
                  <Button variant="outline" className="mt-4" onClick={() => setCreateOpen(true)}>Create your first task</Button>
                )}
              </div>
            ) : (
              <div className="space-y-1">
                {sortedTasks.map((task) => (
                  <TaskRow key={task.id} task={task} isArchivedView={isArchived} />
                ))}
              </div>
            )}
          </>
        )}
      </main>

      <TaskForm open={createOpen} onOpenChange={setCreateOpen} />
    </div>
  );
}
