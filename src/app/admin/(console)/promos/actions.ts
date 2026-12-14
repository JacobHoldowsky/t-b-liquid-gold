"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { promoCodes } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import type { ActionState } from "@/lib/admin/format";

export async function savePromo(data: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = Number(data.get("id")) || 0;
  const code = String(data.get("code") ?? "").trim().toUpperCase().replace(/\s+/g, "");
  if (!/^[A-Z0-9_-]{2,30}$/.test(code)) return { ok: false, message: "A code is 2–30 letters or numbers with no spaces, like HONEY10." };
  const percent = Math.floor(Number(data.get("percent")));
  if (!(percent >= 1 && percent <= 100)) return { ok: false, message: "The discount should be a number from 1 to 100." };
  const rawDate = String(data.get("expiresAt") ?? "").trim();
  let expiresAt: Date | null = null;
  if (rawDate) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(rawDate)) return { ok: false, message: "Please pick the last day from the calendar." };
    // Valid through the end of that day in Israel (UTC+2/+3) — 22:00 UTC is safely past midnight there.
    expiresAt = new Date(`${rawDate}T21:59:59Z`);
    if (Number.isNaN(expiresAt.getTime())) return { ok: false, message: "That date doesn't look right." };
  }
  const values = { code, percent, expiresAt, description: String(data.get("description") ?? "").trim().slice(0, 200) };

  const clash = await db.select({ id: promoCodes.id }).from(promoCodes).where(eq(promoCodes.code, code));
  if (clash.some((c) => c.id !== id)) return { ok: false, message: `You already have a code called ${code}.` };

  if (id) await db.update(promoCodes).set(values).where(eq(promoCodes.id, id));
  else await db.insert(promoCodes).values(values);
  revalidatePath("/admin", "layout");
  return { ok: true, message: id ? "Saved" : "Added" };
}

export async function setPromoActive(id: number, active: boolean): Promise<ActionState> {
  await requireAdmin();
  await db.update(promoCodes).set({ active }).where(eq(promoCodes.id, id));
  revalidatePath("/admin", "layout");
  return { ok: true };
}

export async function deletePromo(id: number): Promise<ActionState> {
  await requireAdmin();
  await db.delete(promoCodes).where(eq(promoCodes.id, id));
  revalidatePath("/admin", "layout");
  return { ok: true };
}
