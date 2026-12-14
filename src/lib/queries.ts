import "server-only";
import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { categories, products, flavors, deliveryOptions } from "@/db/schema";
import type { Region } from "./region";
import {
  categoryVisible,
  flavorActive,
  isListed,
  toShopDelivery,
  toShopProduct,
  type ShopProduct,
} from "./catalog";

export async function getVisibleCategories(region: Region) {
  const rows = await db.select().from(categories).orderBy(asc(categories.sortOrder));
  return rows.filter((c) => categoryVisible(c, region));
}

export async function getCategoryWithProducts(slug: string, region: Region) {
  const [category] = await db.select().from(categories).where(eq(categories.slug, slug));
  if (!category || !categoryVisible(category, region)) return null;
  const rows = await db
    .select()
    .from(products)
    .where(and(eq(products.categoryId, category.id), eq(products.archived, false)))
    .orderBy(asc(products.sortOrder), asc(products.name));
  const list = rows.filter((p) => isListed(p, region)).map((p) => toShopProduct(p, category, region));
  return { category, products: list };
}

export async function getShopProduct(slug: string, region: Region): Promise<ShopProduct | null> {
  const [row] = await db
    .select({ p: products, c: categories })
    .from(products)
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .where(eq(products.slug, slug));
  if (!row || !isListed(row.p, region) || !categoryVisible(row.c, region)) return null;
  return toShopProduct(row.p, row.c, region);
}

export async function getFeaturedProducts(region: Region, limit = 4) {
  const rows = await db
    .select({ p: products, c: categories })
    .from(products)
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .where(and(eq(products.featured, true), eq(products.archived, false)))
    .orderBy(asc(products.sortOrder));
  return rows
    .filter((r) => isListed(r.p, region) && categoryVisible(r.c, region))
    .slice(0, limit)
    .map((r) => toShopProduct(r.p, r.c, region));
}

export async function getFlavorNames(region: Region): Promise<string[]> {
  const rows = await db.select().from(flavors).orderBy(asc(flavors.sortOrder), asc(flavors.name));
  return rows.filter((f) => flavorActive(f, region)).map((f) => f.name);
}

export async function getDeliveryChoices(region: Region) {
  const rows = await db
    .select()
    .from(deliveryOptions)
    .where(and(eq(deliveryOptions.region, region), eq(deliveryOptions.active, true)))
    .orderBy(asc(deliveryOptions.sortOrder), asc(deliveryOptions.id));
  return rows.map(toShopDelivery);
}
