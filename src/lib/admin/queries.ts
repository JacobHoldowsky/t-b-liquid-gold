import "server-only";
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { categories, orderItems, orders, products } from "@/db/schema";
import type { Order, OrderItem, Product } from "@/db/schema";
import type { Region } from "@/lib/region";

/** "2 × Vanilla Creamed Honey, 1 × For Her" for a list of orders. */
export async function itemsByOrder(orderIds: number[]): Promise<Map<number, OrderItem[]>> {
  const map = new Map<number, OrderItem[]>();
  if (!orderIds.length) return map;
  const rows = await db.select().from(orderItems).where(inArray(orderItems.orderId, orderIds)).orderBy(asc(orderItems.id));
  for (const row of rows) {
    const list = map.get(row.orderId) ?? [];
    list.push(row);
    map.set(row.orderId, list);
  }
  return map;
}

export function summarizeItems(items: OrderItem[] | undefined): string {
  if (!items?.length) return "";
  return items.map((i) => `${i.quantity} × ${i.name}`).join(", ");
}

export type StockAlert = { product: Product; region: Region; kind: "soldOut" | "out" | "low"; left: number | null };

/** Listed products that are sold out or running low, per region. */
export async function getStockAlerts(): Promise<StockAlert[]> {
  const rows = await db
    .select({ p: products, c: categories })
    .from(products)
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .where(eq(products.archived, false))
    .orderBy(asc(categories.sortOrder), asc(products.sortOrder));
  const alerts: StockAlert[] = [];
  for (const { p, c } of rows) {
    for (const region of ["IL", "US"] as Region[]) {
      const us = region === "US";
      const listed = (us ? p.activeUS : p.activeIL) && (us ? p.priceUS : p.priceIL) != null && (us ? c.visibleUS : c.visibleIL);
      if (!listed) continue;
      const stock = us ? p.stockUS : p.stockIL;
      if (us ? p.soldOutUS : p.soldOutIL) alerts.push({ product: p, region, kind: "soldOut", left: stock });
      else if (stock != null && stock < p.minQty) alerts.push({ product: p, region, kind: "out", left: stock });
      else if (stock != null && stock <= p.lowStockAt) alerts.push({ product: p, region, kind: "low", left: stock });
    }
  }
  return alerts;
}

export async function getLatestOrders(limit: number): Promise<Order[]> {
  return db
    .select()
    .from(orders)
    .where(sql`${orders.status} <> 'pending'`)
    .orderBy(desc(orders.createdAt))
    .limit(limit);
}

export async function getSales(includePractice: boolean) {
  const practice = includePractice ? sql`true` : sql`${orders.source} <> 'test'`;
  const base = and(eq(orders.paymentStatus, "paid"), sql`${orders.status} <> 'cancelled'`, practice);
  const sum = async (since: ReturnType<typeof sql>) => {
    const rows = await db
      .select({ currency: orders.currency, total: sql<number>`coalesce(sum(${orders.total}),0)::int`, count: sql<number>`count(*)::int` })
      .from(orders)
      .where(and(base, sql`${orders.paidAt} >= ${since}`))
      .groupBy(orders.currency);
    const by = Object.fromEntries(rows.map((r) => [r.currency, r]));
    return {
      ILS: by.ILS?.total ?? 0,
      USD: by.USD?.total ?? 0,
      count: rows.reduce((n, r) => n + r.count, 0),
    };
  };
  const [month, last30] = await Promise.all([
    sum(sql`date_trunc('month', now() at time zone 'Asia/Jerusalem') at time zone 'Asia/Jerusalem'`),
    sum(sql`now() - interval '30 days'`),
  ]);
  const days = await db
    .select({
      day: sql<string>`to_char((${orders.paidAt} at time zone 'Asia/Jerusalem')::date, 'YYYY-MM-DD')`,
      count: sql<number>`count(*)::int`,
    })
    .from(orders)
    .where(and(base, sql`${orders.paidAt} >= now() - interval '15 days'`))
    .groupBy(sql`1`);
  return { month, last30, days: Object.fromEntries(days.map((d) => [d.day, d.count])) as Record<string, number> };
}
