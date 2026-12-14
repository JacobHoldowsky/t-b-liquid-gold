import Link from "next/link";
import { eq, sql } from "drizzle-orm";
import { AlertTriangle, ArrowRight, ChevronRight, Mail, PackageOpen, Plus, Sparkles, Truck } from "lucide-react";
import { db } from "@/db";
import { messages, orders } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { formatMoney, type Region } from "@/lib/region";
import { getSettings } from "@/lib/settings";
import { getLatestOrders, getSales, getStockAlerts, itemsByOrder, summarizeItems } from "@/lib/admin/queries";
import { timeAgo } from "@/lib/admin/format";
import { StatusBadge, Thumb } from "../_components/bits";

export const metadata = { title: "Home" };

function greeting() {
  const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jerusalem", hour: "numeric", hour12: false }).format(new Date()));
  if (hour < 5) return "Good evening";
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export default async function AdminHome({ searchParams }: { searchParams: Promise<{ practice?: string }> }) {
  const admin = await requireAdmin();
  const includePractice = (await searchParams).practice === "1";

  const [statusRows, [{ unread }], alerts, sales, latest, settings] = await Promise.all([
    db.select({ status: orders.status, count: sql<number>`count(*)::int` }).from(orders).groupBy(orders.status),
    db.select({ unread: sql<number>`count(*)::int` }).from(messages).where(eq(messages.read, false)),
    getStockAlerts(),
    getSales(includePractice),
    getLatestOrders(6),
    getSettings(),
  ]);
  const count = Object.fromEntries(statusRows.map((r) => [r.status, r.count])) as Record<string, number>;
  const items = await itemsByOrder(latest.map((o) => o.id));

  const todo = [
    { label: "New orders", n: count.new ?? 0, href: "/admin/orders?tab=new", icon: Sparkles, tone: "bg-burgundy-soft text-burgundy" },
    { label: "Being prepared", n: count.preparing ?? 0, href: "/admin/orders?tab=preparing", icon: PackageOpen, tone: "bg-honey-soft text-[#7a5408]" },
    { label: "On their way / ready", n: count.ready ?? 0, href: "/admin/orders?tab=ready", icon: Truck, tone: "bg-[#e2ecf7] text-[#2a527c]" },
    { label: "Unread messages", n: unread, href: "/admin/messages", icon: Mail, tone: "bg-leaf-soft text-[#2c5a37]" },
  ];

  // Last 14 days, oldest first.
  const dayFmt = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem" });
  const days = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(Date.now() - (13 - i) * 86400_000);
    const key = dayFmt.format(d);
    return {
      key,
      n: sales.days[key] ?? 0,
      label: new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jerusalem", weekday: "narrow" }).format(d),
      full: new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jerusalem", weekday: "short", day: "numeric", month: "short" }).format(d),
    };
  });
  const peak = Math.max(1, ...days.map((d) => d.n));
  const allClear = todo.every((t) => t.n === 0) && alerts.length === 0;

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="eyebrow mb-1.5">
            {new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jerusalem", weekday: "long", day: "numeric", month: "long" }).format(new Date())}
          </div>
          <h1 className="text-4xl sm:text-5xl">
            {greeting()}, {admin.name.split(" ")[0]}
          </h1>
        </div>
        <Link href="/admin/orders/new" className="btn btn-primary">
          <Plus className="size-4" /> Add an order by hand
        </Link>
      </header>

      {!settings.checkoutEnabled && (
        <Link href="/admin/settings" className="flex items-start gap-3 rounded-2xl border border-[#e6c3c3] bg-[#fbeaea] p-4 text-[#7d1f1f]">
          <AlertTriangle className="mt-0.5 size-5 shrink-0" />
          <span>
            <strong className="block">Online ordering is switched off.</strong>
            <span className="text-sm">Customers can browse but can&apos;t pay right now. Tap here to switch it back on in Settings.</span>
          </span>
        </Link>
      )}

      <section>
        <h2 className="mb-3 text-2xl">Needs your attention</h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {todo.map(({ label, n, href, icon: Icon, tone }) => (
            <Link key={label} href={href} className={`card group flex flex-col justify-between gap-5 p-4 transition-shadow hover:shadow-soft sm:p-5 ${n === 0 ? "opacity-60" : ""}`}>
              <span className={`flex size-10 items-center justify-center rounded-full ${tone}`}>
                <Icon className="size-5" strokeWidth={1.75} />
              </span>
              <span>
                <span className="font-display block text-5xl leading-none">{n}</span>
                <span className="mt-1.5 flex items-center justify-between text-sm text-muted">
                  {label}
                  <ChevronRight className="size-4 opacity-0 transition-opacity group-hover:opacity-100" />
                </span>
              </span>
            </Link>
          ))}
        </div>
        {allClear && <p className="mt-3 text-muted">All caught up — nothing is waiting for you. 🍯</p>}
      </section>

      {alerts.length > 0 && (
        <section className="card p-5 sm:p-6">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-2xl">Running low</h2>
            <Link href="/admin/stock" className="btn btn-outline btn-sm">
              Update stock <ArrowRight className="size-4" />
            </Link>
          </div>
          <ul className="divide-y divide-line">
            {alerts.slice(0, 8).map((a) => (
              <li key={`${a.product.id}-${a.region}`} className="flex items-center gap-3 py-2.5">
                <Thumb src={a.product.imageUrl} fit={a.product.imageFit} size={44} />
                <Link href={`/admin/products/${a.product.id}`} className="min-w-0 flex-1 truncate font-medium hover:text-burgundy">
                  {a.product.name}
                </Link>
                <span className="badge">{a.region === "US" ? "USA" : "Israel"}</span>
                {a.kind === "low" ? <span className="badge badge-gold">{a.left} left</span> : <span className="badge badge-red">Sold out</span>}
              </li>
            ))}
          </ul>
          {alerts.length > 8 && <p className="hint mt-2">…and {alerts.length - 8} more on the Stock page.</p>}
        </section>
      )}

      <section className="grid gap-4 lg:grid-cols-5">
        <div className="card p-5 sm:p-6 lg:col-span-2">
          <h2 className="text-2xl">Sales</h2>
          <dl className="mt-4 space-y-5">
            {[
              { title: "This month", s: sales.month },
              { title: "Last 30 days", s: sales.last30 },
            ].map(({ title, s }) => (
              <div key={title}>
                <dt className="text-sm text-muted">
                  {title} · {s.count} order{s.count === 1 ? "" : "s"}
                </dt>
                <dd className="font-display mt-1 flex flex-wrap items-baseline gap-x-5 text-4xl leading-none">
                  <span>{formatMoney(s.ILS, "IL")}</span>
                  <span className="text-honey-deep">{formatMoney(s.USD, "US")}</span>
                </dd>
              </div>
            ))}
          </dl>
          <p className="hint mt-5">
            {includePractice ? (
              <>Including practice orders. <Link href="/admin" className="underline underline-offset-2">Hide them</Link></>
            ) : (
              <>Paid orders only; practice orders are left out. <Link href="/admin?practice=1" className="underline underline-offset-2">Include them</Link></>
            )}
          </p>
        </div>

        <div className="card flex flex-col p-5 sm:p-6 lg:col-span-3">
          <h2 className="text-2xl">Orders, last 14 days</h2>
          <div className="mt-5 flex flex-1 items-end gap-1.5 sm:gap-2.5" role="img" aria-label={`Orders per day for the last 14 days: ${days.map((d) => `${d.full} ${d.n}`).join(", ")}`}>
            {days.map((d) => (
              <div key={d.key} className="flex flex-1 flex-col items-center gap-1.5" title={`${d.full}: ${d.n} order${d.n === 1 ? "" : "s"}`}>
                <span className="text-xs tabular-nums text-muted">{d.n || ""}</span>
                <span className="flex h-28 w-full items-end">
                  <span
                    className={`w-full rounded-t-md ${d.n ? "bg-honey" : "bg-line"}`}
                    style={{ height: d.n ? `${Math.max(8, (d.n / peak) * 100)}%` : "3px" }}
                  />
                </span>
                <span className="text-[0.7rem] uppercase text-muted">{d.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="card p-5 sm:p-6">
        <div className="mb-2 flex items-center justify-between gap-3">
          <h2 className="text-2xl">Latest orders</h2>
          <Link href="/admin/orders" className="btn btn-outline btn-sm">
            All orders <ArrowRight className="size-4" />
          </Link>
        </div>
        {latest.length === 0 ? (
          <p className="py-6 text-muted">No orders yet. They&apos;ll show up here the moment someone pays.</p>
        ) : (
          <ul className="divide-y divide-line">
            {latest.map((o) => (
              <li key={o.id}>
                <Link href={`/admin/orders/${o.id}`} className="-mx-2 flex items-center gap-3 rounded-xl px-2 py-3 hover:bg-sand/60">
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="font-medium">{o.customerName}</span>
                      <span className="text-sm text-muted">{o.number}</span>
                      <StatusBadge order={o} />
                    </span>
                    <span className="mt-0.5 block truncate text-sm text-muted">{summarizeItems(items.get(o.id))}</span>
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="block font-medium tabular-nums">{formatMoney(o.total, o.region as Region)}</span>
                    <span className="block text-xs text-muted">{timeAgo(o.createdAt)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
