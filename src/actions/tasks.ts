"use server";

import { revalidatePath } from "next/cache";
import * as dal from "@/lib/dal";

function reval() { revalidatePath("/"); }

export async function createTaskAction(formData: FormData) {
  "use server";
  const title = (formData.get("title") as string)?.trim();
  if (!title) throw new Error("Title is required");
  dal.createTask({
    title,
    description: formData.get("description") as string || "",
    due_date: (formData.get("due_date") as string) || null,
    topic: (formData.get("topic") as string)?.trim() || "",
    priority: formData.get("priority") ? Number(formData.get("priority")) : null,
    effort_hours: formData.get("effort_hours") ? Number(formData.get("effort_hours")) : null,
  });
  reval();
}

export async function updateTaskAction(id: number, data: { title?: string; description?: string; due_date?: string | null; topic?: string; priority?: number | null; effort_hours?: number | null }) {
  "use server";
  dal.updateTask(id, data);
  reval();
}

export async function changeStatusAction(id: number, status: dal.TaskStatus) {
  "use server";
  dal.changeStatus(id, status);
  reval();
}

export async function archiveTaskAction(id: number) {
  "use server";
  dal.archiveTask(id);
  reval();
}

export async function unarchiveTaskAction(id: number) {
  "use server";
  dal.unarchiveTask(id);
  reval();
}

// ── Tags ──
export async function addTagToTaskAction(taskId: number, tagId: number) {
  "use server";
  dal.addTagToTask(taskId, tagId);
  reval();
}

export async function removeTagFromTaskAction(taskId: number, tagId: number) {
  "use server";
  dal.removeTagFromTask(taskId, tagId);
  reval();
}

// ── Dependencies ──
export async function addDependencyAction(blockerId: number, blockedId: number) {
  "use server";
  return dal.addDependency(blockerId, blockedId);
}

export async function removeDependencyAction(blockerId: number, blockedId: number) {
  "use server";
  dal.removeDependency(blockerId, blockedId);
  reval();
}
