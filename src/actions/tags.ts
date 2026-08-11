"use server";

import { revalidatePath } from "next/cache";
import {
  createTag as dalCreateTag,
  renameTag as dalRenameTag,
  colourTag as dalColourTag,
  deleteTag as dalDeleteTag,
} from "@/lib/dal";

export async function createTagAction(name: string, colour: string) {
  const tag = dalCreateTag(name, colour);
  revalidatePath("/");
  return tag;
}

export async function renameTagAction(id: number, name: string) {
  const tag = dalRenameTag(id, name);
  revalidatePath("/");
  return tag;
}

export async function colourTagAction(id: number, colour: string) {
  dalColourTag(id, colour);
  revalidatePath("/");
}

export async function deleteTagAction(id: number) {
  dalDeleteTag(id);
  revalidatePath("/");
}
