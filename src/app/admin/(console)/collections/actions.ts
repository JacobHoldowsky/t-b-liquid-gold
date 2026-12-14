"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { categories } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import type { ActionState } from "@/lib/admin/format";

function refresh() {
  revalidatePath("/admin", "layout");
  revalidatePath("/", "layout");
}

export async function setCollectionVisible(id: number, region: string, visible: boolean): Promise<ActionState> {
  await requireAdmin();
  if (region !== "IL" && region !== "US") return { ok: false };
  await db
    .update(categories)
    .set(region === "US" ? { visibleUS: visible } : { visibleIL: visible })
    .where(eq(categories.id, id));
  refresh();
  return { ok: true };
}

export async function saveCollection(data: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = Number(data.get("id")) || 0;
  const name = String(data.get("name") ?? "").trim().slice(0, 80);
  if (!id || !name) return { ok: false, message: "A collection needs a name." };
  const text = (key: string, max: number) => String(data.get(key) ?? "").trim().slice(0, max);
  await db
    .update(categories)
    .set({
      name,
      tagline: text("tagline", 200),
      intro: text("intro", 2000),
      notice: text("notice", 1000),
      sortOrder: Math.floor(Number(data.get("sortOrder")) || 0),
    })
    .where(eq(categories.id, id));
  refresh();
  return { ok: true };
}
