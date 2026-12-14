"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { deliveryOptions } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { parseMoney, slugify, type ActionState } from "@/lib/admin/format";

function refresh() {
  revalidatePath("/admin", "layout");
  revalidatePath("/", "layout");
}

export async function saveDeliveryOption(data: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = Number(data.get("id")) || 0;
  const region = data.get("region") === "US" ? "US" : "IL";
  const label = String(data.get("label") ?? "").trim().slice(0, 120);
  if (!label) return { ok: false, message: "Please give this option a name customers will recognise." };
  const whatsappOnly = data.get("whatsappOnly") === "on";
  const price = parseMoney(data.get("price"));
  if (Number.isNaN(price) || (price != null && price < 0)) return { ok: false, message: "That price doesn't look right. Use numbers only, like 35 or 12.50." };
  const values = {
    label,
    price: price ?? 0,
    isPickup: data.get("isPickup") === "on",
    whatsappOnly,
    towns: String(data.get("towns") ?? "").trim().slice(0, 2000),
    note: String(data.get("note") ?? "").trim().slice(0, 500),
    sortOrder: Math.floor(Number(data.get("sortOrder")) || 0),
  };

  if (id) {
    await db.update(deliveryOptions).set(values).where(eq(deliveryOptions.id, id));
    refresh();
    return { ok: true };
  }

  const all = await db.select({ code: deliveryOptions.code, region: deliveryOptions.region, sortOrder: deliveryOptions.sortOrder }).from(deliveryOptions);
  const taken = new Set(all.map((o) => o.code));
  const base = `${region.toLowerCase()}-${slugify(label) || "delivery"}`.slice(0, 50);
  let code = base;
  for (let n = 2; taken.has(code); n++) code = `${base}-${n}`;
  const last = Math.max(0, ...all.filter((o) => o.region === region).map((o) => o.sortOrder));
  await db.insert(deliveryOptions).values({ ...values, code, region, sortOrder: values.sortOrder || last + 10 });
  refresh();
  return { ok: true, message: "Added" };
}

export async function setDeliveryActive(id: number, active: boolean): Promise<ActionState> {
  await requireAdmin();
  await db.update(deliveryOptions).set({ active }).where(eq(deliveryOptions.id, id));
  refresh();
  return { ok: true };
}

export async function deleteDeliveryOption(id: number): Promise<ActionState> {
  await requireAdmin();
  await db.delete(deliveryOptions).where(eq(deliveryOptions.id, id));
  refresh();
  return { ok: true };
}
