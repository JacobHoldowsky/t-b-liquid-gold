import type { MetadataRoute } from "next";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { categories, products } from "@/db/schema";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = (process.env.SITE_URL || "http://localhost:3000").replace(/\/$/, "");
  const [cats, prods] = await Promise.all([
    db.select().from(categories),
    db.select({ p: products, c: categories }).from(products).innerJoin(categories, eq(products.categoryId, categories.id)).where(and(eq(products.archived, false))),
  ]);
  const visible = (c: typeof categories.$inferSelect) => c.visibleIL || c.visibleUS;
  return [
    { url: `${site}/`, priority: 1 },
    ...cats.filter(visible).map((c) => ({ url: `${site}/shop/${c.slug}`, priority: 0.8 })),
    ...prods.filter((r) => visible(r.c) && (r.p.activeIL || r.p.activeUS)).map((r) => ({ url: `${site}/product/${r.p.slug}`, priority: 0.6 })),
    { url: `${site}/about`, priority: 0.5 },
    { url: `${site}/contact`, priority: 0.4 },
    { url: `${site}/wholesale`, priority: 0.4 },
  ];
}
