"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { archiveTaskAction, unarchiveTaskAction, changeStatusAction } from "@/actions/tasks";
import { TaskForm } from "./task-form";
import type { Task, TaskStatus } from "@/lib/dal";

const STATUS_OPTIONS: TaskStatus[] = ["Todo", "InProgress", "Complete"];
const STATUS_STYLES: Record<TaskStatus, string> = {
  Todo: "bg-muted text-muted-foreground",
  InProgress: "bg-primary/15 text-primary",
  Complete: "bg-green-500/15 text-green-700 dark:text-green-400",
};
const STATUS_DOT: Record<TaskStatus, string> = {
  Todo: "bg-muted-foreground",
  InProgress: "bg-primary",
  Complete: "bg-green-500",
};

const PRIORITY_STYLE: Record<number, { label: string; cls: string }> = {
  0: { label: "P0", cls: "bg-red-500/15 text-red-700 dark:text-red-400" },
  1: { label: "P1", cls: "bg-orange-500/15 text-orange-700 dark:text-orange-400" },
  2: { label: "P2", cls: "bg-amber-500/15 text-amber-700 dark:text-amber-400" },
  3: { label: "P3", cls: "bg-blue-500/15 text-blue-700 dark:text-blue-400" },
};

const RECURRENCE_LABELS: Record<string, string> = {
  daily: "Daily", weekly: "Weekly", monthly: "Monthly", custom: "Custom",
};

interface TaskRowProps {
  task: Task;
  isArchivedView?: boolean;
  snippetTitle?: string;
  snippetDesc?: string;
}

function formatDate(dateStr: string | null) {
  if (!dateStr) return null;
  const parts = dateStr.split("-");
  if (parts.length !== 3) return dateStr;
  const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  return `${months[parseInt(parts[1], 10) - 1]} ${parseInt(parts[2], 10)}`;
}

const STATUS_LABEL: Record<TaskStatus, string> = {
  Todo: "To do", InProgress: "In progress", Complete: "Done",
};

export function TaskRow({ task, isArchivedView, snippetTitle, snippetDesc }: TaskRowProps) {
  const [editOpen, setEditOpen] = useState(false);

  async function handleStatusChange(status: TaskStatus) {
    await changeStatusAction(task.id, status);
  }

  async function handleArchive() {
    if (isArchivedView) await unarchiveTaskAction(task.id);
    else await archiveTaskAction(task.id);
  }

  const prioInfo = task.priority != null ? PRIORITY_STYLE[task.priority] : null;
  const blockers = task.blocker_details || [];
  const blocks = task.blocks_details || [];
  const hasDeps = blockers.length > 0 || blocks.length > 0;

  return (
    <>
      <div className="group flex items-start gap-3 p-3 rounded-lg hover:bg-accent/50 transition-colors border border-transparent hover:border-border">
        <div className="flex items-center gap-2 pt-0.5 shrink-0">
          <button
            onClick={() => {
              const next = STATUS_OPTIONS[(STATUS_OPTIONS.indexOf(task.status) + 1) % STATUS_OPTIONS.length];
              handleStatusChange(next);
            }}
            className={`w-4 h-4 rounded-full border-2 flex items-center justify-center transition-colors ${
              task.status === "Complete" ? "bg-green-500 border-green-500"
                : task.status === "InProgress" ? "border-primary bg-primary/20"
                : "border-muted-foreground/40 hover:border-primary"
            }`}
            aria-label={`Status: ${task.status}. Click to change.`}
          >
            {task.status === "Complete" && (
              <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
            )}
          </button>
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            {prioInfo && (
              <Badge variant="secondary" className={`text-[10px] px-1.5 py-0 h-4 shrink-0 ${prioInfo.cls}`}>
                {prioInfo.label}
              </Badge>
            )}
            <button
              onClick={() => setEditOpen(true)}
              className={`text-sm font-medium text-left truncate hover:text-primary transition-colors ${
                task.status === "Complete" ? "line-through text-muted-foreground" : ""
              }`}
            >
              {snippetTitle ? <span dangerouslySetInnerHTML={{ __html: snippetTitle }} /> : task.title}
            </button>
            {task.is_overdue && (
              <Badge variant="destructive" className="text-[10px] px-1.5 py-0 h-4 shrink-0">Overdue</Badge>
            )}
            {/* Dependencies popover */}
            {hasDeps && (
              <Popover>
                <PopoverTrigger className={`text-[10px] px-1.5 py-0 h-4 rounded shrink-0 border transition-colors hover:bg-accent cursor-pointer ${
                    blockers.length > 0
                      ? "border-amber-500/50 text-amber-600 dark:text-amber-400"
                      : "border-border text-muted-foreground"
                  }`}>
                  {blockers.length > 0 ? `Blocked (${blockers.length})` : `Depends (${blocks.length})`}
                </PopoverTrigger>
                <PopoverContent className="w-72 p-3" align="start">
                  <div className="space-y-3">
                    {blockers.length > 0 && (
                      <div>
                        <p className="text-xs font-medium text-amber-600 dark:text-amber-400 mb-1.5">Blocked by</p>
                        <ul className="space-y-1">
                          {blockers.map((b) => (
                            <li key={b.id} className="flex items-center gap-2 text-xs">
                              <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${STATUS_DOT[b.status]}`} />
                              <span className={b.status === "Complete" ? "line-through text-muted-foreground" : ""}>{b.title}</span>
                              <Badge variant="secondary" className="text-[9px] px-1 py-0 h-3.5 ml-auto">{STATUS_LABEL[b.status]}</Badge>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {blocks.length > 0 && (
                      <div>
                        <p className="text-xs font-medium text-primary mb-1.5">Blocks</p>
                        <ul className="space-y-1">
                          {blocks.map((b) => (
                            <li key={b.id} className="flex items-center gap-2 text-xs">
                              <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${STATUS_DOT[b.status]}`} />
                              <span className={b.status === "Complete" ? "line-through text-muted-foreground" : ""}>{b.title}</span>
                              <Badge variant="secondary" className="text-[9px] px-1 py-0 h-3.5 ml-auto">{STATUS_LABEL[b.status]}</Badge>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </PopoverContent>
              </Popover>
            )}
            {task.recurrence && (
              <span className="text-[10px] text-muted-foreground shrink-0" title={`Repeats ${RECURRENCE_LABELS[task.recurrence.interval_type] || task.recurrence.interval_type}`}>
                <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="inline-block -mt-0.5"><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/></svg>
              </span>
            )}
          </div>
          {(task.description || snippetDesc) && (
            <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">
              {snippetDesc ? <span dangerouslySetInnerHTML={{ __html: snippetDesc }} /> : task.description}
            </p>
          )}
          <div className="flex items-center gap-2 mt-1.5 flex-wrap">
            {task.tags?.map((tag) => (
              <span key={tag.id} className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0 h-4 rounded-full" style={{ backgroundColor: tag.colour + "22", color: tag.colour }}>
                <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: tag.colour }} />
                {tag.name}
              </span>
            ))}
            {task.topic && (
              <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-4">{task.topic}</Badge>
            )}
            {task.due_date && (
              <span className={`text-[10px] ${task.is_overdue ? "text-destructive font-medium" : "text-muted-foreground"}`}>
                {formatDate(task.due_date)}
              </span>
            )}
            {task.effort_hours != null && (
              <span className="text-[10px] text-muted-foreground">{task.effort_hours}h</span>
            )}
          </div>
        </div>

        <div className="shrink-0 flex items-center gap-2">
          <Badge variant="secondary" className={`text-[10px] px-1.5 py-0 h-5 ${STATUS_STYLES[task.status]}`}>
            <span className={`w-1.5 h-1.5 rounded-full mr-1 ${STATUS_DOT[task.status]}`} />
            {task.status}
          </Badge>

          <div className="opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setEditOpen(true)} aria-label="Edit task">
              <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/></svg>
            </Button>
            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={handleArchive} aria-label={isArchivedView ? "Unarchive" : "Archive"}>
              {isArchivedView ? (
                <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="5" x="2" y="3" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/></svg>
              )}
            </Button>
          </div>
        </div>
      </div>
      <TaskForm open={editOpen} onOpenChange={setEditOpen} task={task} />
    </>
  );
}
