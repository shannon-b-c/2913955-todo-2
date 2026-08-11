"use client";

import { useState } from "react";
import { Sidebar } from "./sidebar";
import { TaskRow } from "./task-row";
import { TaskForm } from "./task-form";
import { Button } from "@/components/ui/button";
import type { Task } from "@/lib/dal";

interface TodayViewProps {
  overdueTasks: Task[];
  dueToday: Task[];
  inProgress: Task[];
  activeTasks: Task[];
  archivedTasks: Task[];
}

export function TodayView({ overdueTasks, dueToday, inProgress, activeTasks, archivedTasks }: TodayViewProps) {
  const [createOpen, setCreateOpen] = useState(false);

  const total = overdueTasks.length + dueToday.length + inProgress.length;

  return (
    <div className="flex min-h-screen">
      <Sidebar activeView="today" taskCount={activeTasks.length} archivedCount={archivedTasks.length} />

      <main className="flex-1 p-6 max-w-4xl">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl font-semibold">Today</h2>
            <p className="text-sm text-muted-foreground">
              {total} task{total !== 1 ? "s" : ""} need{total === 1 ? "s" : ""} attention
            </p>
          </div>
          <Button onClick={() => setCreateOpen(true)} size="sm">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mr-1"><path d="M5 12h14"/><path d="M12 5v14"/></svg>
            Add task
          </Button>
        </div>

        {total === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" className="text-muted-foreground/40 mb-4"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
            <p className="text-muted-foreground">All clear! Nothing due or in progress.</p>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Overdue section */}
            {overdueTasks.length > 0 && (
              <section>
                <h3 className="text-sm font-medium text-destructive mb-2 flex items-center gap-2">
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/></svg>
                  Overdue ({overdueTasks.length})
                </h3>
                <div className="space-y-1">
                  {overdueTasks.map((task) => (
                    <TaskRow key={task.id} task={task} />
                  ))}
                </div>
              </section>
            )}

            {/* Due today section */}
            {dueToday.length > 0 && (
              <section>
                <h3 className="text-sm font-medium mb-2 flex items-center gap-2">
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                  Due today ({dueToday.length})
                </h3>
                <div className="space-y-1">
                  {dueToday.map((task) => (
                    <TaskRow key={task.id} task={task} />
                  ))}
                </div>
              </section>
            )}

            {/* In progress section */}
            {inProgress.length > 0 && (
              <section>
                <h3 className="text-sm font-medium text-primary mb-2 flex items-center gap-2">
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2v4"/><path d="m16.2 7.8 2.9-2.9"/><path d="M18 12h4"/><path d="m16.2 16.2 2.9 2.9"/><path d="M12 18v4"/><path d="m4.9 19.1 2.9-2.9"/><path d="M2 12h4"/><path d="m4.9 4.9 2.9 2.9"/></svg>
                  In progress ({inProgress.length})
                </h3>
                <div className="space-y-1">
                  {inProgress.map((task) => (
                    <TaskRow key={task.id} task={task} />
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </main>

      <TaskForm open={createOpen} onOpenChange={setCreateOpen} />
    </div>
  );
}
