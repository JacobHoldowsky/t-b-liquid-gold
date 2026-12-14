import Link from "next/link";
import { sql } from "drizzle-orm";
import { Download, Plus, Search } from "lucide-react";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { formatMoney, type Region } from "@/lib/region";
import { ORDER_TABS, findOrders, readOrderFilter } from "@/lib/admin/order-filter";
import { itemsByOrder, summarizeItems } from "@/lib/admin/queries";
import { formatDateTime } from "@/lib/admin/format";
import { Empty, PageHeader, RegionFlag, StatusBadge } from "../../_components/bits";

export const metadata = { title: "Orders" };

export default async function OrdersPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdmin();
  const filter = readOrderFilter(await searchParams);
  const [list, statusRows] = await Promise.all([
    findOrders(filter),
    db.select({ status: orders.status, count: sql<number>`count(*)::int` }).from(orders).groupBy(orders.status),
  ]);
  const items = await itemsByOrder(list.map((o) => o.id));
  const countBy = Object.fromEntries(statusRows.map((r) => [r.status, r.count])) as Record<string, number>;
  const tabCount = (statuses: readonly string[]) => statuses.reduce((n, s) => n + (countBy[s] ?? 0), 0);

  const href = (patch: Partial<typeof filter>) => {
    const next = { ...filter, ...patch };
    const p = new URLSearchParams();
    if (next.tab !== "todo") p.set("tab", next.tab);
    if (next.q) p.set("q", next.q);
    if (next.region) p.set("region", next.region);
    const s = p.toString();
    return `/admin/orders${s ? `?${s}` : ""}`;
  };
  const exportHref = href({}).replace("/admin/orders", "/admin/orders/export");

  return (
    <div>
      <PageHeader
        title="Orders"
        actions={
          <>
            <a href={exportHref} className="btn btn-outline btn-sm">
              <Download className="size-4" /> Download list
            </a>
            <Link href="/admin/orders/new" className="btn btn-primary btn-sm">
              <Plus className="size-4" /> Add order
            </Link>
          </>
        }
      />

      <div className="-mx-4 mb-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <div className="flex w-max gap-1.5">
          {ORDER_TABS.map((t) => {
            const active = !filter.q && filter.tab === t.key;
            const n = tabCount(t.statuses);
            return (
              <Link
                key={t.key}
                href={href({ tab: t.key, q: "" })}
                className={`flex min-h-10 items-center gap-1.5 rounded-full border px-4 text-sm font-medium ${
                  active ? "border-burgundy bg-burgundy text-paper" : "border-line bg-paper text-ink hover:border-burgundy"
                }`}
              >
                {t.label}
                {n > 0 && <span className={`text-xs ${active ? "opacity-80" : "text-muted"}`}>{n}</span>}
              </Link>
            );
          })}
        </div>
      </div>

      <form className="mb-5 flex flex-wrap gap-2" action="/admin/orders">
        {filter.tab !== "todo" && <input type="hidden" name="tab" value={filter.tab} />}
        <div className="relative min-w-0 flex-1 basis-60">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <input name="q" defaultValue={filter.q} placeholder="Search by name, phone, order number, city…" className="field pl-10" aria-label="Search orders" />
        </div>
        <select name="region" defaultValue={filter.region} className="field w-auto" aria-label="Shop">
          <option value="">Israel + USA</option>
          <option value="IL">Israel only</option>
          <option value="US">USA only</option>
        </select>
        <button className="btn btn-outline">Search</button>
        {(filter.q || filter.region) && (
          <Link href={href({ q: "", region: "" })} className="btn btn-ghost">
            Clear
          </Link>
        )}
      </form>

      {filter.q && (
        <p className="mb-3 text-sm text-muted">
          {list.length} order{list.length === 1 ? "" : "s"} matching “{filter.q}” (searching all orders)
        </p>
      )}

      {list.length === 0 ? (
        <Empty>{filter.q ? "No orders match that search." : filter.tab === "todo" ? "Nothing to do right now — you're all caught up. 🍯" : "No orders here."}</Empty>
      ) : (
        <>
          {/* Phone: cards */}
          <ul className="space-y-3 md:hidden">
            {list.map((o) => (
              <li key={o.id}>
                <Link href={`/admin/orders/${o.id}`} className="card block p-4 active:bg-sand/50">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="truncate text-lg font-medium leading-tight">{o.customerName}</div>
                      <div className="mt-0.5 text-sm text-muted">
                        {o.number} · {formatDateTime(o.createdAt)}
                      </div>
                    </div>
                    <div className="shrink-0 text-lg font-medium tabular-nums">{formatMoney(o.total, o.region as Region)}</div>
                  </div>
                  <p className="mt-2 line-clamp-2 text-sm">{summarizeItems(items.get(o.id))}</p>
                  <p className="mt-1 truncate text-sm text-muted">{o.isPickup ? "Pickup" : o.deliveryLabel ? `Delivery · ${o.city || o.deliveryLabel}` : "No delivery needed"}</p>
                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    <StatusBadge order={o} />
                    <RegionFlag region={o.region} />
                    {o.source === "test" && <span className="badge">Practice</span>}
                    {o.source === "manual" && <span className="badge">Entered by hand</span>}
                    {o.giftNote && <span className="badge badge-gold">Gift note</span>}
                  </div>
                </Link>
              </li>
            ))}
          </ul>

          {/* Desktop: table */}
          <div className="card hidden overflow-hidden md:block">
            <table className="w-full text-left text-[0.95rem]">
              <thead className="border-b border-line bg-sand/50 text-xs uppercase tracking-wider text-muted">
                <tr>
                  <th className="px-4 py-3 font-medium">Order</th>
                  <th className="px-4 py-3 font-medium">Customer</th>
                  <th className="px-4 py-3 font-medium">Items</th>
                  <th className="px-4 py-3 font-medium">Delivery</th>
                  <th className="px-4 py-3 text-right font-medium">Total</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {list.map((o) => (
                  <tr key={o.id} className="relative align-top hover:bg-sand/40">
                    <td className="whitespace-nowrap px-4 py-3">
                      <Link href={`/admin/orders/${o.id}`} className="font-medium text-burgundy after:absolute after:inset-0">
                        {o.number}
                      </Link>
                      <div className="text-sm text-muted">{formatDateTime(o.createdAt)}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium">{o.customerName}</div>
                      <div className="text-sm text-muted">{o.customerPhone}</div>
                    </td>
                    <td className="max-w-xs px-4 py-3">
                      <div className="line-clamp-2">{summarizeItems(items.get(o.id))}</div>
                      {o.giftNote && <span className="badge badge-gold mt-1">Gift note</span>}
                    </td>
                    <td className="max-w-[14rem] px-4 py-3 text-sm">
                      <div className="truncate">{o.isPickup ? "Pickup" : o.city || (o.deliveryLabel ? o.deliveryLabel : "—")}</div>
                      <div className="mt-1 flex flex-wrap gap-1">
                        <RegionFlag region={o.region} />
                        {o.source === "test" && <span className="badge">Practice</span>}
                        {o.source === "manual" && <span className="badge">By hand</span>}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-medium tabular-nums">{formatMoney(o.total, o.region as Region)}</td>
                    <td className="px-4 py-3">
                      <StatusBadge order={o} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {list.length >= 300 && <p className="hint mt-3">Showing the latest 300. Use search to find older orders.</p>}
        </>
      )}
    </div>
  );
}
