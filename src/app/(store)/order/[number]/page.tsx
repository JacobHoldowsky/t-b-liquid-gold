import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, Gift, MapPin, PackageCheck, Sparkles, Truck } from "lucide-react";
import { getOrderByNumberAndToken } from "@/lib/orders";
import { readyLabel } from "@/lib/order-status";
import { formatMoney, regionInfo, type Region } from "@/lib/region";
import { Photo } from "@/components/store/Photo";

export const metadata: Metadata = { title: "Your order", robots: { index: false, follow: false } };

type Props = { params: Promise<{ number: string }>; searchParams: Promise<{ key?: string }> };

export default async function OrderStatusPage({ params, searchParams }: Props) {
  const [{ number }, { key }] = await Promise.all([params, searchParams]);
  const found = key ? await getOrderByNumberAndToken(decodeURIComponent(number), key) : null;
  if (!found || found.order.status === "pending") notFound();
  const { order, items } = found;
  const region = order.region as Region;
  const cancelled = order.status === "cancelled";

  const steps = [
    { key: "new", label: "Order received", text: "We have your order — thank you!", icon: Sparkles },
    { key: "preparing", label: "Being prepared", text: "Packed by hand, with lots of love.", icon: Gift },
    {
      key: "ready",
      label: readyLabel(order.isPickup, region),
      text: order.isPickup ? "Come by whenever suits you — we'll be in touch to arrange a time." : "Your order has left us and is heading your way.",
      icon: order.isPickup ? MapPin : Truck,
    },
    { key: "completed", label: order.isPickup ? "Picked up" : "Delivered", text: "Enjoy every spoonful.", icon: PackageCheck },
  ];
  const current = steps.findIndex((s) => s.key === order.status);
  const date = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" }).format(order.paidAt ?? order.createdAt);

  return (
    <div className="container-page max-w-3xl pt-10 md:pt-16">
      <p className="eyebrow">Order {order.number}</p>
      <h1 className="mt-3 text-5xl md:text-6xl">{cancelled ? "This order was cancelled" : steps[current]?.label ?? "Your order"}</h1>
      <p className="mt-3 text-muted">Placed {date}</p>

      {cancelled ? (
        <p className="card mt-8 p-6 text-ink/80">
          If this is unexpected, please{" "}
          <a href={regionInfo[region].whatsapp} target="_blank" rel="noopener noreferrer" className="text-burgundy underline underline-offset-4">
            message us on WhatsApp
          </a>{" "}
          and we'll sort it out.
        </p>
      ) : (
        <ol className="card mt-8 p-6 md:p-8">
          {steps.map((step, i) => {
            const done = i < current || order.status === "completed";
            const active = i === current && !done;
            const Icon = step.icon;
            return (
              <li key={step.key} className="relative flex gap-4 pb-7 last:pb-0">
                {i < steps.length - 1 ? (
                  <span aria-hidden className={`absolute left-[19px] top-10 h-[calc(100%-2.5rem)] w-0.5 ${i < current ? "bg-leaf" : "bg-line"}`} />
                ) : null}
                <span
                  className={`relative grid h-10 w-10 shrink-0 place-items-center rounded-full ${
                    done ? "bg-leaf text-white" : active ? "bg-burgundy text-paper ring-4 ring-burgundy-soft" : "border border-line bg-cream text-muted"
                  }`}
                >
                  {done ? <Check size={18} /> : <Icon size={18} strokeWidth={1.6} />}
                </span>
                <div className={done || active ? "" : "opacity-50"}>
                  <p className="font-display text-2xl leading-tight">
                    {step.label}
                    {active ? <span className="sr-only"> (current step)</span> : null}
                  </p>
                  {active || (done && i === steps.length - 1) ? <p className="mt-0.5 text-[15px] text-muted">{step.text}</p> : null}
                </div>
              </li>
            );
          })}
        </ol>
      )}

      <div className="mt-6 grid gap-6 md:grid-cols-[1.4fr_1fr]">
        <div className="card p-6">
          <h2 className="eyebrow">What you ordered</h2>
          <ul className="mt-2 divide-y divide-line">
            {items.map((i) => (
              <li key={i.id} className="flex items-center gap-4 py-3">
                <Photo src={i.imageUrl} alt="" sizes="56px" className="h-16 w-14 shrink-0 rounded-lg" />
                <div className="min-w-0 flex-1">
                  <p className="font-display text-xl leading-tight">
                    {i.quantity} × {i.name}
                  </p>
                  {i.flavors ? <p className="text-[13px] text-muted">{i.flavors}</p> : null}
                </div>
                <p className="tabular-nums">{formatMoney(i.lineTotal, region)}</p>
              </li>
            ))}
          </ul>
          <dl className="mt-2 space-y-1.5 border-t border-line pt-4 text-[15px]">
            {order.discount ? (
              <div className="flex justify-between gap-6">
                <dt className="text-muted">Discount</dt>
                <dd className="tabular-nums">−{formatMoney(order.discount, region)}</dd>
              </div>
            ) : null}
            {order.deliveryLabel ? (
              <div className="flex justify-between gap-6">
                <dt className="text-muted">{order.deliveryLabel}</dt>
                <dd className="shrink-0 tabular-nums">{order.deliveryFee ? formatMoney(order.deliveryFee, region) : "Free"}</dd>
              </div>
            ) : null}
            <div className="flex items-baseline justify-between">
              <dt className="font-medium">Total</dt>
              <dd className="font-display text-3xl tabular-nums">{formatMoney(order.total, region)}</dd>
            </div>
          </dl>
        </div>
        <div className="space-y-6">
          {order.deliveryLabel || order.recipientName ? (
            <div className="card p-6">
              <h2 className="eyebrow">{order.isPickup ? "Pickup" : "Delivering to"}</h2>
              <p className="mt-3 text-[15px] leading-relaxed text-ink/80">
                {order.recipientName ? (
                  <>
                    <span className="font-medium text-ink">{order.recipientName}</span>
                    <br />
                  </>
                ) : null}
                {order.isPickup ? "Ramat Eshkol, Jerusalem" : [order.institution, order.city].filter(Boolean).join(", ") || order.deliveryLabel}
              </p>
            </div>
          ) : null}
          <div className="card p-6">
            <h2 className="eyebrow">Need anything?</h2>
            <p className="mt-3 text-[15px] text-ink/80">Change of plans or a question about your order — we're a message away.</p>
            <a href={regionInfo[region].whatsapp} target="_blank" rel="noopener noreferrer" className="btn btn-outline btn-sm mt-4">
              WhatsApp us
            </a>
          </div>
        </div>
      </div>
      <Link href="/" className="btn btn-ghost mt-8">
        ← Back to the shop
      </Link>
    </div>
  );
}
