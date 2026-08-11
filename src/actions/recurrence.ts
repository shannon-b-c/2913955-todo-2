"use server";

import { revalidatePath } from "next/cache";
import * as dal from "@/lib/dal";

export async function setRecurrenceAction(taskId: number, intervalType: dal.RecurrenceType, intervalDays?: number, endDate?: string | null) {
  "use server";
  dal.setRecurrence(taskId, intervalType, intervalDays, endDate);
  revalidatePath("/");
}

export async function removeRecurrenceAction(taskId: number) {
  "use server";
  dal.removeRecurrence(taskId);
  revalidatePath("/");
}
