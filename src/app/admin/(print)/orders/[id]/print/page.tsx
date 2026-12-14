import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { orderItems, orders } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { formatDate } from "@/lib/admin/format";
import { PrintBar } from "./print-bar";

export const metadata = { title: "Packing slip" };

export default async function PrintOrder({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const [order] = await db.select().from(orders).where(eq(orders.id, id));
  if (!order) notFound();
  const items = await db.select().from(orderItems).where(eq(orderItems.orderId, id)).orderBy(asc(orderItems.id));

  const building = [order.apartment && `Apt ${order.apartment}`, order.floor && `Floor ${order.floor}`, order.entryCode && `Entry code ${order.entryCode}`].filter(Boolean);
  const cityLine = [order.city, order.state, order.zip].filter(Boolean).join(", ");
  const count = items.reduce((n, i) => n + i.quantity, 0);

  return (
    <div className="min-h-dvh bg-white text-black">
      <PrintBar backHref={`/admin/orders/${order.id}`} />
      <div className="mx-auto max-w-[190mm] px-6 py-8 text-[15px] leading-relaxed print:px-0 print:py-0">
        <header className="flex items-start justify-between gap-6 border-b-2 border-black pb-4">
          <div>
            <div className="font-display text-3xl">T&amp;B Liquid Gold</div>
            <div className="text-sm">Packing slip</div>
          </div>
          <div className="text-right">
            <div className="font-display text-3xl">{order.number}</div>
            <div className="text-sm">
              {formatDate(order.createdAt)} · {order.region === "US" ? "USA" : "Israel"}
            </div>
          </div>
        </header>

        <div className="mt-5 grid grid-cols-2 gap-6">
          <div>
            <div className="text-xs font-semibold uppercase tracking-widest">{order.isPickup ? "Pickup" : "Deliver to"}</div>
            {order.recipientName || order.address ? (
              <div className="mt-1">
                <div className="text-xl font-semibold">{order.recipientName || order.customerName}</div>
                {order.institution && <div className="font-semibold">{order.institution}</div>}
                {order.address && <div>{order.address}</div>}
                {building.length > 0 && <div>{building.join(" · ")}</div>}
                {cityLine && <div>{cityLine}</div>}
                {order.recipientPhone && <div>Phone: {order.recipientPhone}</div>}
              </div>
            ) : (
              <div className="mt-1 text-xl font-semibold">{order.isPickup ? order.customerName : "No delivery address"}</div>
            )}
            {order.deliveryLabel && <div className="mt-2 text-sm">{order.deliveryLabel}</div>}
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-widest">Ordered by</div>
            <div className="mt-1">
              <div className="font-semibold">{order.customerName}</div>
              {order.customerPhone && <div>{order.customerPhone}</div>}
              {order.customerEmail && <div className="break-all">{order.customerEmail}</div>}
            </div>
          </div>
        </div>

        <table className="mt-6 w-full border-collapse">
          <thead>
            <tr className="border-b border-black text-left text-xs uppercase tracking-widest">
              <th className="w-10 py-2">✓</th>
              <th className="w-14 py-2">Qty</th>
              <th className="py-2">Item</th>
            </tr>
          </thead>
          <tbody>
            {items.map((i) => (
              <tr key={i.id} className="border-b border-neutral-300 align-top">
                <td className="py-3">
                  <span className="inline-block size-5 border border-black" />
                </td>
                <td className="py-3 text-xl font-semibold">{i.quantity}</td>
                <td className="py-3">
                  <div className="text-lg font-semibold">{i.name}</div>
                  {i.flavors && <div>Flavors: {i.flavors}</div>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-2 text-sm">
          {count} item{count === 1 ? "" : "s"} in total
        </p>

        {order.giftNote && (
          <section className="mt-6 border-2 border-black p-4" style={{ breakInside: "avoid" }}>
            <div className="text-xs font-semibold uppercase tracking-widest">Gift note — write on the card</div>
            <p className="font-display mt-2 whitespace-pre-wrap text-2xl leading-snug">{order.giftNote}</p>
          </section>
        )}
        {order.comments && (
          <section className="mt-5" style={{ breakInside: "avoid" }}>
            <div className="text-xs font-semibold uppercase tracking-widest">Customer&apos;s comments</div>
            <p className="mt-1 whitespace-pre-wrap">{order.comments}</p>
          </section>
        )}
        {order.internalNotes && (
          <section className="mt-5" style={{ breakInside: "avoid" }}>
            <div className="text-xs font-semibold uppercase tracking-widest">Our notes</div>
            <p className="mt-1 whitespace-pre-wrap">{order.internalNotes}</p>
          </section>
        )}
      </div>
    </div>
  );
}
