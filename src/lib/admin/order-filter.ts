import "server-only";
import { and, desc, eq, ilike, inArray, or, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { orders, type OrderStatus } from "@/db/schema";
import { OPEN_STATUSES } from "@/lib/order-status";

export const ORDER_TABS = [
  { key: "todo", label: "To do", statuses: OPEN_STATUSES },
  { key: "new", label: "New", statuses: ["new"] },
  { key: "preparing", label: "Preparing", statuses: ["preparing"] },
  { key: "ready", label: "On its way", statuses: ["ready"] },
  { key: "completed", label: "Completed", statuses: ["completed"] },
  { key: "cancelled", label: "Cancelled", statuses: ["cancelled"] },
  { key: "pending", label: "Unpaid", statuses: ["pending"] },
] as const satisfies readonly { key: string; label: string; statuses: readonly OrderStatus[] }[];

export type OrderFilter = { tab: string; q: string; region: string };

export function readOrderFilter(params: Record<string, string | string[] | undefined>): OrderFilter {
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const tab = ORDER_TABS.some((t) => t.key === one(params.tab)) ? one(params.tab) : "todo";
  const region = one(params.region) === "IL" || one(params.region) === "US" ? one(params.region) : "";
  return { tab, q: one(params.q).trim().slice(0, 100), region };
}

function searchClause(q: string): SQL | undefined {
  if (!q) return undefined;
  const like = `%${q.replace(/[%_\\]/g, "\\$&")}%`;
  return or(
    ilike(orders.number, like),
    ilike(orders.customerName, like),
    ilike(orders.customerEmail, like),
    ilike(orders.customerPhone, like),
    ilike(orders.recipientName, like),
    ilike(orders.recipientPhone, like),
    ilike(orders.city, like),
  );
}

export async function findOrders(filter: OrderFilter, limit = 300) {
  const tab = ORDER_TABS.find((t) => t.key === filter.tab) ?? ORDER_TABS[0];
  const search = searchClause(filter.q);
  return db
    .select()
    .from(orders)
    .where(
      and(
        // Searching looks through every order, whatever tab you're on.
        search ? undefined : inArray(orders.status, [...tab.statuses]),
        search,
        filter.region ? eq(orders.region, filter.region) : undefined,
      ),
    )
    .orderBy(desc(orders.createdAt))
    .limit(limit);
}
