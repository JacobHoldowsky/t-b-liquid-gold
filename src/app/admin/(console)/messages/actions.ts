"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { messages } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import type { ActionState } from "@/lib/admin/format";

export async function setMessageRead(id: number, read: boolean): Promise<ActionState> {
  await requireAdmin();
  await db.update(messages).set({ read }).where(eq(messages.id, id));
  revalidatePath("/admin", "layout");
  return { ok: true };
}

export async function deleteMessage(id: number): Promise<ActionState> {
  await requireAdmin();
  await db.delete(messages).where(eq(messages.id, id));
  revalidatePath("/admin", "layout");
  return { ok: true };
}
