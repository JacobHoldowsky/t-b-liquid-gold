import type { Metadata } from "next";
import Link from "next/link";
import { Check } from "lucide-react";
import { getOrderByNumberAndToken } from "@/lib/orders";
import { formatMoney, type Region } from "@/lib/region";
import { ClearCart } from "@/components/store/ClearCart";
import { Photo } from "@/components/store/Photo";

export const metadata: Metadata = { title: "Thank you", robots: { index: false } };

export default async function SuccessPage({ searchParams }: { searchParams: Promise<{ order?: string; key?: string }> }) {
  const { order: number, key } = await searchParams;
  const found = number && key ? await getOrderByNumberAndToken(number, key) : null;
  const order = found?.order;
  const region = (order?.region ?? "IL") as Region;

  return (
    <div className="container-page max-w-2xl pt-14 text-center md:pt-20">
      <ClearCart />
      <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-leaf-soft text-leaf">
        <Check size={30} />
      </span>
      <p className="eyebrow mt-6">{order ? `Order ${order.number}` : "Order received"}</p>
      <h1 className="mt-3 text-5xl md:text-6xl">Thank you{order ? `, ${order.customerName.trim().split(" ")[0]}` : ""}!</h1>
      <p className="mx-auto mt-5 max-w-md text-lg text-muted">
        Your order is in and we're getting it ready with lots of love.
        {order?.customerEmail ? ` A confirmation is on its way to ${order.customerEmail}.` : " A confirmation email is on its way."}
      </p>
      {order?.source === "test" ? <p className="badge badge-gold mt-4">Practice order — nothing was charged</p> : null}

      {found && order ? (
        <div className="card mt-10 p-6 text-left">
          <ul className="divide-y divide-line">
            {found.items.map((i) => (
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
          <dl className="mt-3 space-y-1.5 border-t border-line pt-4 text-[15px]">
            {order.deliveryLabel ? (
              <div className="flex justify-between gap-6">
                <dt className="text-muted">{order.deliveryLabel}</dt>
                <dd className="shrink-0 tabular-nums">{order.deliveryFee ? formatMoney(order.deliveryFee, region) : "Free"}</dd>
              </div>
            ) : null}
            <div className="flex items-baseline justify-between">
              <dt className="font-medium">Total paid</dt>
              <dd className="font-display text-3xl tabular-nums">{formatMoney(order.total, region)}</dd>
            </div>
          </dl>
        </div>
      ) : null}
      <div className="mt-10 flex flex-wrap justify-center gap-3">
        {order ? (
          <Link href={`/order/${order.number}?key=${order.token}`} className="btn btn-primary btn-lg">
            Track your order
          </Link>
        ) : null}
        <Link href="/" className={order ? "btn btn-outline btn-lg" : "btn btn-primary btn-lg"}>
          Back to the shop
        </Link>
      </div>
    </div>
  );
}
