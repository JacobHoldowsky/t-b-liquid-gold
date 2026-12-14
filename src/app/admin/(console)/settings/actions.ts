"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { adminUsers } from "@/db/schema";
import { hashPassword, requireAdmin, verifyPassword } from "@/lib/auth";
import { saveSettings } from "@/lib/settings";
import type { ActionState } from "@/lib/admin/format";

function refresh() {
  revalidatePath("/admin", "layout");
  revalidatePath("/", "layout");
}
const text = (data: FormData, key: string, max: number) => String(data.get(key) ?? "").trim().slice(0, max);

export async function setCheckoutEnabled(enabled: boolean): Promise<ActionState> {
  await requireAdmin();
  await saveSettings({ checkoutEnabled: enabled });
  refresh();
  return { ok: true };
}

export async function setAnnouncementEnabled(enabled: boolean): Promise<ActionState> {
  await requireAdmin();
  await saveSettings({ announcementEnabled: enabled });
  refresh();
  return { ok: true };
}

export async function saveCheckoutMessage(data: FormData): Promise<ActionState> {
  await requireAdmin();
  const message = text(data, "checkoutClosedMessage", 500);
  if (!message) return { ok: false, message: "Please write a short message for customers." };
  await saveSettings({ checkoutClosedMessage: message });
  refresh();
  return { ok: true };
}

export async function saveAnnouncement(data: FormData): Promise<ActionState> {
  await requireAdmin();
  await saveSettings({ announcement: text(data, "announcement", 200) });
  refresh();
  return { ok: true };
}

/** Returns the tidied list, or null when one of the addresses is wrong. */
function emailList(raw: string): string | null {
  const parts = raw.split(/[,;\s]+/).map((s) => s.trim().toLowerCase()).filter(Boolean);
  if (parts.some((p) => !z.email().safeParse(p).success)) return null;
  return [...new Set(parts)].join(", ");
}

export async function saveNotifyEmails(data: FormData): Promise<ActionState> {
  await requireAdmin();
  const il = emailList(text(data, "notifyEmailsIL", 500));
  const us = emailList(text(data, "notifyEmailsUS", 500));
  if (il == null || us == null) return { ok: false, message: "One of those email addresses doesn't look right. Separate addresses with commas." };
  await saveSettings({ notifyEmailsIL: il, notifyEmailsUS: us });
  refresh();
  return { ok: true };
}

export async function saveCheckoutNotes(data: FormData): Promise<ActionState> {
  await requireAdmin();
  await saveSettings({ checkoutNoteIL: text(data, "checkoutNoteIL", 600), checkoutNoteUS: text(data, "checkoutNoteUS", 600) });
  refresh();
  return { ok: true };
}

export async function changePassword(data: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const current = String(data.get("current") ?? "");
  const next = String(data.get("next") ?? "");
  const again = String(data.get("again") ?? "");
  if (next.length < 10) return { ok: false, message: "Your new password needs at least 10 characters." };
  if (next.length > 200) return { ok: false, message: "That password is too long." };
  if (next !== again) return { ok: false, message: "The two new passwords don't match." };
  const [user] = await db.select().from(adminUsers).where(eq(adminUsers.id, admin.id));
  if (!user || !(await verifyPassword(current, user.passwordHash))) return { ok: false, message: "Your current password isn't right." };
  await db.update(adminUsers).set({ passwordHash: await hashPassword(next) }).where(eq(adminUsers.id, admin.id));
  return { ok: true, message: "Password changed" };
}

export async function addAdmin(data: FormData): Promise<ActionState> {
  await requireAdmin();
  const name = text(data, "name", 80);
  const email = text(data, "email", 200).toLowerCase();
  const password = String(data.get("password") ?? "");
  if (!name) return { ok: false, message: "Please add their name." };
  if (!z.email().safeParse(email).success) return { ok: false, message: "That email address doesn't look right." };
  if (password.length < 10 || password.length > 200) return { ok: false, message: "Their password needs at least 10 characters." };
  const existing = await db.select({ id: adminUsers.id }).from(adminUsers).where(eq(adminUsers.email, email));
  if (existing.length) return { ok: false, message: "Someone with that email can already log in." };
  await db.insert(adminUsers).values({ name, email, passwordHash: await hashPassword(password) });
  revalidatePath("/admin", "layout");
  return { ok: true, message: `${name} can now log in` };
}

export async function removeAdmin(id: number): Promise<ActionState> {
  const admin = await requireAdmin();
  if (id === admin.id) return { ok: false, message: "You can't remove your own login." };
  await db.delete(adminUsers).where(eq(adminUsers.id, id));
  revalidatePath("/admin", "layout");
  return { ok: true };
}
