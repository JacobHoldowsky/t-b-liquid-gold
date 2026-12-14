"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { adminUsers } from "@/db/schema";
import { createSession, destroySession, recordFailedAttempt, tooManyAttempts, verifyPassword } from "@/lib/auth";
import type { ActionState } from "@/lib/admin/format";

function safeNext(value: unknown): string {
  const next = String(value ?? "");
  // Only ever send people back into the admin, never to another site.
  return /^\/admin(\/[\w\-/]*)?(\?[\w\-=&%]*)?$/.test(next) && !next.startsWith("/admin/login") ? next : "/admin";
}

export async function login(data: FormData): Promise<ActionState> {
  const email = String(data.get("email") ?? "").trim().toLowerCase().slice(0, 200);
  const password = String(data.get("password") ?? "").slice(0, 500);
  if (!email || !password) return { ok: false, message: "Please enter your email and password." };

  const ip = ((await headers()).get("x-forwarded-for") ?? "unknown").split(",")[0].trim();
  const keys = [`email:${email}`, `ip:${ip}`];
  if (await tooManyAttempts(keys)) {
    return { ok: false, message: "Too many tries. Please wait 15 minutes and try again." };
  }

  const [user] = await db.select().from(adminUsers).where(eq(adminUsers.email, email));
  const valid = user ? await verifyPassword(password, user.passwordHash) : false;
  if (!user || !valid) {
    await recordFailedAttempt(keys);
    return { ok: false, message: "That email and password don't match. Please try again." };
  }

  await db.update(adminUsers).set({ lastLoginAt: new Date() }).where(eq(adminUsers.id, user.id));
  await createSession({ id: user.id, email: user.email, name: user.name });
  redirect(safeNext(data.get("next")));
}

export async function logout() {
  await destroySession();
  redirect("/admin/login");
}
