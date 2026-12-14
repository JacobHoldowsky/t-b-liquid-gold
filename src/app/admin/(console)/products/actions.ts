"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import { categories, orderItems, products } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { saveProductImage } from "@/lib/storage";
import { parseMoney, slugify, type ActionState } from "@/lib/admin/format";

function refresh() {
  revalidatePath("/admin", "layout");
  revalidatePath("/", "layout");
}

async function uniqueSlug(base: string, exceptId?: number): Promise<string> {
  const root = slugify(base) || "product";
  for (let i = 0; i < 50; i++) {
    const candidate = i === 0 ? root : `${root}-${i + 1}`;
    const [clash] = await db
      .select({ id: products.id })
      .from(products)
      .where(exceptId ? and(eq(products.slug, candidate), ne(products.id, exceptId)) : eq(products.slug, candidate));
    if (!clash) return candidate;
  }
  return `${root}-${Date.now()}`;
}

const text = (data: FormData, key: string, max = 2000) => String(data.get(key) ?? "").trim().slice(0, max);
const on = (data: FormData, key: string) => data.get(key) === "on";
function wholeNumber(data: FormData, key: string, min: number, max: number, fallback: number): number {
  const n = Number(String(data.get(key) ?? "").trim());
  return Number.isInteger(n) ? Math.min(max, Math.max(min, n)) : fallback;
}

export async function saveProduct(data: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = Number(data.get("id")) || null;
  const name = text(data, "name", 150);
  if (!name) return { ok: false, message: "Please give the product a name." };

  const categoryId = Number(data.get("categoryId"));
  const [category] = await db.select().from(categories).where(eq(categories.id, categoryId));
  if (!category) return { ok: false, message: "Please choose a collection." };

  const region = (r: "IL" | "US") => {
    const price = parseMoney(data.get(`price${r}`));
    const active = on(data, `active${r}`);
    const counted = on(data, `count${r}`);
    return {
      price,
      active,
      soldOut: on(data, `soldOut${r}`),
      stock: counted ? wholeNumber(data, `stock${r}`, 0, 100000, 0) : null,
    };
  };
  const il = region("IL");
  const us = region("US");
  for (const [label, r] of [["Israel", il], ["USA", us]] as const) {
    if (Number.isNaN(r.price)) return { ok: false, message: `The ${label} price doesn't look right. Use numbers only, like 45 or 15.50.` };
    if (r.active && r.price == null) return { ok: false, message: `Add a price for ${label}, or switch off “Sell in ${label}”.` };
  }

  let imageUrl = text(data, "imageUrl", 500);
  const photo = data.get("photo");
  if (photo instanceof File && photo.size > 0) {
    try {
      imageUrl = await saveProductImage(photo);
    } catch (err) {
      return { ok: false, message: err instanceof Error ? err.message : "The photo could not be uploaded." };
    }
  }

  const allFlavors = on(data, "allFlavors");
  const values = {
    name,
    categoryId,
    description: text(data, "description"),
    notes: text(data, "notes"),
    size: text(data, "size", 100),
    imageUrl,
    imageFit: data.get("imageFit") === "cover" ? "cover" : "contain",
    priceIL: il.price,
    priceUS: us.price,
    activeIL: il.active,
    activeUS: us.active,
    soldOutIL: il.soldOut,
    soldOutUS: us.soldOut,
    stockIL: il.stock,
    stockUS: us.stock,
    lowStockAt: wholeNumber(data, "lowStockAt", 0, 10000, 5),
    flavorSlots: allFlavors ? 0 : wholeNumber(data, "flavorSlots", 0, 8, 0),
    allFlavors,
    minQty: wholeNumber(data, "minQty", 1, 1000, 1),
    needsDelivery: on(data, "needsDelivery"),
    featured: on(data, "featured"),
    sortOrder: wholeNumber(data, "sortOrder", -100000, 100000, 0),
    updatedAt: new Date(),
  };

  if (id) {
    const wanted = slugify(text(data, "slug", 80));
    const [current] = await db.select().from(products).where(eq(products.id, id));
    if (!current) return { ok: false, message: "This product no longer exists." };
    const slug = wanted && wanted !== current.slug ? await uniqueSlug(wanted, id) : current.slug;
    await db.update(products).set({ ...values, slug }).where(eq(products.id, id));
    refresh();
    return { ok: true, message: "Saved" };
  }

  const slug = await uniqueSlug(text(data, "slug", 80) || name);
  const [created] = await db.insert(products).values({ ...values, slug }).returning({ id: products.id });
  refresh();
  redirect(`/admin/products/${created.id}?added=1`);
}

export async function duplicateProduct(id: number): Promise<ActionState> {
  await requireAdmin();
  const [p] = await db.select().from(products).where(eq(products.id, id));
  if (!p) return { ok: false, message: "Product not found." };
  const { id: _id, createdAt: _c, updatedAt: _u, ...rest } = p;
  void _id; void _c; void _u;
  const [copy] = await db
    .insert(products)
    .values({
      ...rest,
      name: `${p.name} (copy)`,
      slug: await uniqueSlug(`${p.slug}-copy`),
      legacyId: null,
      // A copy starts hidden so it can be edited before customers see it.
      activeIL: false,
      activeUS: false,
      featured: false,
    })
    .returning({ id: products.id });
  refresh();
  redirect(`/admin/products/${copy.id}?copied=1`);
}

export async function setArchived(id: number, archived: boolean): Promise<ActionState> {
  await requireAdmin();
  await db.update(products).set({ archived, updatedAt: new Date() }).where(eq(products.id, id));
  refresh();
  return { ok: true };
}

/** Only products that were never ordered can be removed completely. */
export async function deleteProduct(id: number): Promise<ActionState> {
  await requireAdmin();
  const [{ count }] = await db.select({ count: sql<number>`count(*)::int` }).from(orderItems).where(eq(orderItems.productId, id));
  if (count > 0) return { ok: false, message: "This product is part of past orders, so it can only be archived." };
  await db.delete(products).where(eq(products.id, id));
  refresh();
  redirect("/admin/products");
}
