"use client";

import { useState } from "react";
import { Sidebar } from "./sidebar";
import { TaskForm } from "./task-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { changeStatusAction } from "@/actions/tasks";
import type { Task, TaskStatus } from "@/lib/dal";

const COLUMNS: { status: TaskStatus; label: string; color: string; dot: string }[] = [
  { status: "Todo", label: "To Do", color: "border-t-muted-foreground/40", dot: "bg-muted-foreground" },
  { status: "InProgress", label: "In Progress", color: "border-t-primary", dot: "bg-primary" },
  { status: "Complete", label: "Done", color: "border-t-green-500", dot: "bg-green-500" },
];

interface KanbanBoardProps {
  tasks: Task[];
  activeTasks: Task[];
  archivedTasks: Task[];
}

function formatDate(dateStr: string | null) {
  if (!dateStr) return null;
  const parts = dateStr.split("-");
  if (parts.length !== 3) return dateStr;
  const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  return `${months[parseInt(parts[1], 10) - 1]} ${parseInt(parts[2], 10)}`;
}

export function KanbanBoard({ tasks, activeTasks, archivedTasks }: KanbanBoardProps) {
  const [dragOver, setDragOver] = useState<TaskStatus | null>(null);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  function handleDragStart(e: React.DragEvent, taskId: number) {
    e.dataTransfer.setData("text/plain", String(taskId));
    e.dataTransfer.effectAllowed = "move";
  }

  function handleDragOver(e: React.DragEvent, status: TaskStatus) {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    setDragOver(status);
  }

  function handleDragLeave() {
    setDragOver(null);
  }

  async function handleDrop(e: React.DragEvent, newStatus: TaskStatus) {
    e.preventDefault();
    setDragOver(null);
    const taskId = parseInt(e.dataTransfer.getData("text/plain"));
    if (!isNaN(taskId)) {
      await changeStatusAction(taskId, newStatus);
    }
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar activeView="board" taskCount={activeTasks.length} archivedCount={archivedTasks.length} />

      <main className="flex-1 p-6">
        <h2 className="text-xl font-semibold mb-6">Board</h2>

        <div className="grid grid-cols-3 gap-4 min-h-[calc(100vh-120px)]">
          {COLUMNS.map((col) => {
            const colTasks = tasks.filter((t) => t.status === col.status);
            return (
              <div
                key={col.status}
                onDragOver={(e) => handleDragOver(e, col.status)}
                onDragLeave={handleDragLeave}
                onDrop={(e) => handleDrop(e, col.status)}
                className={`rounded-lg bg-accent/30 border-t-2 ${col.color} transition-colors ${
                  dragOver === col.status ? "bg-accent/60 ring-2 ring-primary/30" : ""
                }`}
              >
                <div className="flex items-center gap-2 p-3 pb-2">
                  <span className={`w-2 h-2 rounded-full ${col.dot}`} />
                  <span className="text-sm font-medium">{col.label}</span>
                  <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4 ml-auto">
                    {colTasks.length}
                  </Badge>
                </div>

                <div className="p-2 space-y-2 overflow-y-auto max-h-[calc(100vh-180px)]">
                  {colTasks.map((task) => (
                    <div
                      key={task.id}
                      draggable
                      onDragStart={(e) => handleDragStart(e, task.id)}
                      onClick={() => setEditingTask(task)}
                      className="p-3 rounded-md bg-card border border-border cursor-grab active:cursor-grabbing hover:border-primary/40 transition-colors group/card"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className={`text-sm font-medium ${task.status === "Complete" ? "line-through text-muted-foreground" : ""}`}>
                          {task.title}
                        </span>
                        {task.is_overdue && (
                          <Badge variant="destructive" className="text-[9px] px-1 py-0 h-3.5 shrink-0">Overdue</Badge>
                        )}
                      </div>
                      {task.description && (
                        <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{task.description}</p>
                      )}
                      <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                        {task.tags?.map((tag) => (
                          <span key={tag.id} className="inline-flex items-center gap-0.5 text-[9px] px-1 py-0 h-3.5 rounded-full" style={{ backgroundColor: tag.colour + "22", color: tag.colour }}>
                            <span className="w-1 h-1 rounded-full" style={{ backgroundColor: tag.colour }} />
                            {tag.name}
                          </span>
                        ))}
                        {task.topic && (
                          <Badge variant="outline" className="text-[9px] px-1 py-0 h-3.5">{task.topic}</Badge>
                        )}
                        {task.due_date && (
                          <span className={`text-[9px] ${task.is_overdue ? "text-destructive font-medium" : "text-muted-foreground"}`}>
                            {formatDate(task.due_date)}
                          </span>
                        )}
                        {task.priority != null && (
                          <span className={`text-[9px] px-1 rounded ${
                            task.priority === 0 ? "bg-red-500/15 text-red-600" :
                            task.priority === 1 ? "bg-orange-500/15 text-orange-600" :
                            task.priority === 2 ? "bg-amber-500/15 text-amber-600" :
                            "bg-blue-500/15 text-blue-600"
                          }`}>P{task.priority}</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </main>

      {editingTask && (
        <TaskForm open={!!editingTask} onOpenChange={(open) => { if (!open) setEditingTask(null); }} task={editingTask} />
      )}
    </div>
  );
}
