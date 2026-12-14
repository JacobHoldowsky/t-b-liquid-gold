"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { flavors, products } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import type { ActionState } from "@/lib/admin/format";

function refresh() {
  revalidatePath("/admin", "layout");
  revalidatePath("/", "layout");
}
const isRegion = (r: string): r is "IL" | "US" => r === "IL" || r === "US";

export async function setSoldOut(productId: number, region: string, soldOut: boolean): Promise<ActionState> {
  await requireAdmin();
  if (!isRegion(region)) return { ok: false };
  await db
    .update(products)
    .set(region === "US" ? { soldOutUS: soldOut } : { soldOutIL: soldOut })
    .where(eq(products.id, productId));
  refresh();
  return { ok: true };
}

/** quantity null = stop counting this product. */
export async function setStock(productId: number, region: string, quantity: number | null): Promise<ActionState> {
  await requireAdmin();
  if (!isRegion(region)) return { ok: false };
  const value = quantity == null ? null : Math.min(100000, Math.max(0, Math.floor(Number(quantity) || 0)));
  await db
    .update(products)
    .set(region === "US" ? { stockUS: value } : { stockIL: value })
    .where(eq(products.id, productId));
  refresh();
  return { ok: true };
}

export async function setFlavorActive(id: number, region: string, active: boolean): Promise<ActionState> {
  await requireAdmin();
  if (!isRegion(region)) return { ok: false };
  await db
    .update(flavors)
    .set(region === "US" ? { activeUS: active } : { activeIL: active })
    .where(eq(flavors.id, id));
  refresh();
  return { ok: true };
}

export async function addFlavor(data: FormData): Promise<ActionState> {
  await requireAdmin();
  const name = String(data.get("name") ?? "").trim().slice(0, 60);
  if (!name) return { ok: false, message: "Please type the flavor's name." };
  const all = await db.select().from(flavors);
  if (all.some((f) => f.name.toLowerCase() === name.toLowerCase())) return { ok: false, message: "You already have that flavor." };
  const last = Math.max(0, ...all.map((f) => f.sortOrder));
  await db.insert(flavors).values({ name, sortOrder: last + 10 });
  refresh();
  return { ok: true, message: "Added" };
}

export async function renameFlavor(id: number, rawName: string): Promise<ActionState> {
  await requireAdmin();
  const name = rawName.trim().slice(0, 60);
  if (!name) return { ok: false, message: "A flavor needs a name." };
  const all = await db.select().from(flavors);
  if (all.some((f) => f.id !== id && f.name.toLowerCase() === name.toLowerCase())) return { ok: false, message: "You already have that flavor." };
  await db.update(flavors).set({ name }).where(eq(flavors.id, id));
  refresh();
  return { ok: true };
}

export async function removeFlavor(id: number): Promise<ActionState> {
  await requireAdmin();
  await db.delete(flavors).where(eq(flavors.id, id));
  refresh();
  return { ok: true };
}
