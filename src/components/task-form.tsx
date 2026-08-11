"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { createTaskAction, updateTaskAction } from "@/actions/tasks";
import { setRecurrenceAction, removeRecurrenceAction } from "@/actions/recurrence";
import type { Task, RecurrenceType } from "@/lib/dal";

const PRIORITY_LABELS: { value: number | null; label: string; color: string }[] = [
  { value: null, label: "None", color: "text-muted-foreground" },
  { value: 0, label: "P0 — Critical", color: "text-red-600 dark:text-red-400" },
  { value: 1, label: "P1 — High", color: "text-orange-600 dark:text-orange-400" },
  { value: 2, label: "P2 — Medium", color: "text-amber-600 dark:text-amber-400" },
  { value: 3, label: "P3 — Low", color: "text-blue-600 dark:text-blue-400" },
];

const RECURRENCE_OPTIONS: { value: RecurrenceType; label: string }[] = [
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
  { value: "custom", label: "Custom days" },
];

interface TaskFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  task?: Task | null;
}

export function TaskForm({ open, onOpenChange, task }: TaskFormProps) {
  const [title, setTitle] = useState(task?.title ?? "");
  const [description, setDescription] = useState(task?.description ?? "");
  const [dueDate, setDueDate] = useState(task?.due_date ?? "");
  const [topic, setTopic] = useState(task?.topic ?? "");
  const [priority, setPriority] = useState<number | null>(task?.priority ?? null);
  const [effortHours, setEffortHours] = useState(task?.effort_hours?.toString() ?? "");
  const [recurType, setRecurType] = useState<RecurrenceType>(task?.recurrence?.interval_type ?? "daily");
  const [recurDays, setRecurDays] = useState(task?.recurrence?.interval_days?.toString() ?? "14");
  const [recurEnd, setRecurEnd] = useState(task?.recurrence?.end_date ?? "");
  const [pending, setPending] = useState(false);

  const isEditing = !!task;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setPending(true);

    if (isEditing && task) {
      await updateTaskAction(task.id, {
        title: title.trim(),
        description,
        due_date: dueDate || null,
        topic,
        priority,
        effort_hours: effortHours ? parseFloat(effortHours) : null,
      });
    } else {
      const formData = new FormData();
      formData.set("title", title.trim());
      formData.set("description", description);
      formData.set("due_date", dueDate || "");
      formData.set("topic", topic);
      if (priority !== null) formData.set("priority", String(priority));
      if (effortHours) formData.set("effort_hours", effortHours);
      await createTaskAction(formData);
    }

    setPending(false);
    onOpenChange(false);
    if (!isEditing) {
      setTitle("");
      setDescription("");
      setDueDate("");
      setTopic("");
      setPriority(null);
      setEffortHours("");
    }
  }

  async function handleSetRecurrence() {
    if (!task) return;
    const intervalDays = recurType === "custom" ? parseInt(recurDays) || 14 : undefined;
    await setRecurrenceAction(task.id, recurType, intervalDays, recurEnd || null);
  }

  async function handleRemoveRecurrence() {
    if (!task) return;
    await removeRecurrenceAction(task.id);
    setRecurType("daily");
    setRecurDays("14");
    setRecurEnd("");
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit task" : "New task"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title">Title</Label>
            <Input
              id="title"
              placeholder="What needs to be done?"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              autoFocus
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              placeholder="Add details..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="due_date">Due date</Label>
              <Input
                id="due_date"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="topic">Topic</Label>
              <Input
                id="topic"
                placeholder="e.g. Work, Personal"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="priority">Priority</Label>
              <select
                id="priority"
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                value={priority ?? ""}
                onChange={(e) => setPriority(e.target.value === "" ? null : Number(e.target.value))}
              >
                {PRIORITY_LABELS.map((p) => (
                  <option key={String(p.value)} value={p.value ?? ""}>{p.label}</option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="effort">Effort (hours)</Label>
              <Input
                id="effort"
                type="number"
                min="0"
                step="0.5"
                placeholder="e.g. 2"
                value={effortHours}
                onChange={(e) => setEffortHours(e.target.value)}
              />
            </div>
          </div>

          {/* Recurrence (edit mode only) */}
          {isEditing && (
            <div className="border-t pt-4">
              <div className="flex items-center justify-between mb-2">
                <Label className="text-sm font-medium">Recurrence</Label>
                {task?.recurrence && (
                  <Button type="button" variant="ghost" size="sm" className="h-7 text-xs" onClick={handleRemoveRecurrence}>
                    Remove
                  </Button>
                )}
              </div>
              <div className="grid grid-cols-3 gap-2">
                <select
                  className="flex h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm"
                  value={recurType}
                  onChange={(e) => setRecurType(e.target.value as RecurrenceType)}
                >
                  {RECURRENCE_OPTIONS.map((r) => (
                    <option key={r.value} value={r.value}>{r.label}</option>
                  ))}
                </select>
                {recurType === "custom" && (
                  <Input
                    type="number"
                    min="1"
                    placeholder="Days"
                    value={recurDays}
                    onChange={(e) => setRecurDays(e.target.value)}
                    className="h-9"
                  />
                )}
                <Input
                  type="date"
                  placeholder="End date (optional)"
                  value={recurEnd}
                  onChange={(e) => setRecurEnd(e.target.value)}
                  className="h-9"
                />
              </div>
              <Button type="button" variant="outline" size="sm" className="mt-2 h-7 text-xs" onClick={handleSetRecurrence}>
                Save recurrence
              </Button>
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={!title.trim() || pending}>
              {pending ? "Saving..." : isEditing ? "Save changes" : "Create task"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
