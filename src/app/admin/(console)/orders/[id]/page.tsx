import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq, inArray } from "drizzle-orm";
import { ArrowLeft, Check, ExternalLink, Gift, Mail, MapPin, MessageCircle, Phone, Printer } from "lucide-react";
import { db } from "@/db";
import { orderEvents, orderItems, orders, products, type OrderStatus } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { nextStatus, readyLabel, statusLabel } from "@/lib/order-status";
import { formatMoney, type Region } from "@/lib/region";
import { formatDateTime, whatsappLink } from "@/lib/admin/format";
import { RegionFlag, StatusBadge, Thumb } from "../../../_components/bits";
import { ActionForm } from "../../../_components/ui";
import { saveInternalNotes } from "../actions";
import { CancelOrder, MarkPaid, MoreActions, NextStep, StepBack } from "./controls";

export const metadata = { title: "Order" };

const STEPS: OrderStatus[] = ["new", "preparing", "ready", "completed"];

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const [order] = await db.select().from(orders).where(eq(orders.id, id));
  if (!order) notFound();
  const [items, events] = await Promise.all([
    db.select().from(orderItems).where(eq(orderItems.orderId, id)).orderBy(asc(orderItems.id)),
    db.select().from(orderEvents).where(eq(orderEvents.orderId, id)).orderBy(asc(orderEvents.createdAt), asc(orderEvents.id)),
  ]);
  const productIds = items.map((i) => i.productId).filter((n): n is number => n != null);
  const stockRows = productIds.length ? await db.select().from(products).where(inArray(products.id, productIds)) : [];
  const countsStock = stockRows.some((p) => (order.region === "US" ? p.stockUS : p.stockIL) != null);

  const region = order.region as Region;
  const money = (n: number) => formatMoney(n, region);
  const ready = readyLabel(order.isPickup, order.region);
  const label = (s: OrderStatus) => (s === "ready" ? ready : statusLabel[s]);
  const next = nextStatus(order.status);
  const stepIndex = STEPS.indexOf(order.status);
  const paid = order.paymentStatus !== "unpaid";
  const nextButton: Partial<Record<OrderStatus, string>> = {
    preparing: "Start preparing",
    ready: order.isPickup ? "Mark ready for pickup" : region === "US" ? "Mark as shipped" : "Mark out for delivery",
    completed: order.isPickup ? "Mark as picked up" : "Mark as delivered",
  };

  const building = [order.apartment && `Apt ${order.apartment}`, order.floor && `Floor ${order.floor}`, order.entryCode && `Entry code ${order.entryCode}`].filter(Boolean);
  const cityLine = [order.city, order.state, order.zip].filter(Boolean).join(", ");
  const mapQuery = encodeURIComponent([order.address, order.city, order.state, region === "US" ? "USA" : "Israel"].filter(Boolean).join(", "));
  const customerWa = whatsappLink(order.customerPhone, order.region);
  const recipientWa = whatsappLink(order.recipientPhone, order.region);
  const hasDelivery = Boolean(order.deliveryLabel || order.recipientName || order.address);

  return (
    <div>
      <Link href="/admin/orders" className="mb-4 inline-flex min-h-10 items-center gap-1.5 text-sm text-muted hover:text-burgundy">
        <ArrowLeft className="size-4" /> All orders
      </Link>

      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-1.5">
            <StatusBadge order={order} />
            <RegionFlag region={order.region} />
            {order.source === "test" && <span className="badge">Practice order</span>}
            {order.source === "manual" && <span className="badge">Entered by hand</span>}
          </div>
          <h1 className="text-4xl sm:text-5xl">Order {order.number}</h1>
          <p className="mt-2 text-muted">
            {order.customerName} · {formatDateTime(order.createdAt)}
          </p>
        </div>
        <Link href={`/admin/orders/${order.id}/print`} target="_blank" className="btn btn-outline">
          <Printer className="size-4" /> Print packing slip
        </Link>
      </header>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
        {/* Right column on desktop, first on phones: what to do next */}
        <div className="space-y-5 lg:order-2">
          <section className="card p-5">
            <h2 className="mb-4 text-2xl">What&apos;s next</h2>
            {order.status === "pending" && (
              <p className="text-[0.95rem] text-muted">
                This checkout was started but never paid. If the customer paid you another way, you can mark it as paid below; otherwise it&apos;s safe to delete.
              </p>
            )}
            {order.status === "cancelled" && <p className="text-[0.95rem] text-muted">This order was cancelled. Nothing more to do.</p>}
            {stepIndex >= 0 && (
              <ol className="mb-5 space-y-0">
                {STEPS.map((s, i) => {
                  const done = i < stepIndex || order.status === "completed";
                  const current = i === stepIndex && order.status !== "completed";
                  return (
                    <li key={s} className="flex gap-3">
                      <span className="flex flex-col items-center">
                        <span
                          className={`flex size-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold ${
                            done ? "border-leaf bg-leaf text-white" : current ? "border-burgundy bg-burgundy text-paper" : "border-line bg-paper text-muted"
                          }`}
                        >
                          {done ? <Check className="size-4" /> : i + 1}
                        </span>
                        {i < STEPS.length - 1 && <span className={`my-0.5 h-5 w-px ${done ? "bg-leaf" : "bg-line"}`} />}
                      </span>
                      <span className={`pt-0.5 text-[0.95rem] ${current ? "font-semibold" : done ? "text-ink" : "text-muted"}`}>
                        {s === "new" ? "Order received" : label(s)}
                      </span>
                    </li>
                  );
                })}
              </ol>
            )}
            {next && (
              <NextStep
                id={order.id}
                next={next}
                label={nextButton[next] ?? label(next)}
                canEmail={next === "ready" && Boolean(order.customerEmail)}
                emailHint={`Email ${order.customerName.split(" ")[0]} to say it's ${order.isPickup ? "ready for pickup" : "on its way"}`}
              />
            )}
            {order.status === "completed" && <p className="text-[0.95rem] text-leaf">All done — this order is complete.</p>}
            {stepIndex > 0 && (
              <div className="mt-1">
                <StepBack id={order.id} to={STEPS[stepIndex - 1]} label={`Oops — move back to “${STEPS[stepIndex - 1] === "new" ? "New" : label(STEPS[stepIndex - 1])}”`} />
              </div>
            )}
            {!paid && order.status !== "cancelled" && (
              <div className="mt-4">
                <MarkPaid id={order.id} hasEmail={Boolean(order.customerEmail)} />
              </div>
            )}
          </section>

          <section className="card p-5">
            <h2 className="mb-3 text-2xl">Customer</h2>
            <p className="text-lg font-medium">{order.customerName}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {order.customerPhone && (
                <a href={`tel:${order.customerPhone.replace(/[^\d+]/g, "")}`} className="btn btn-outline btn-sm">
                  <Phone className="size-4" /> {order.customerPhone}
                </a>
              )}
              {customerWa && (
                <a href={customerWa} target="_blank" rel="noreferrer" className="btn btn-outline btn-sm">
                  <MessageCircle className="size-4" /> WhatsApp
                </a>
              )}
              {order.customerEmail && (
                <a href={`mailto:${order.customerEmail}?subject=${encodeURIComponent(`Your T&B Liquid Gold order ${order.number}`)}`} className="btn btn-outline btn-sm max-w-full">
                  <Mail className="size-4 shrink-0" /> <span className="truncate">{order.customerEmail}</span>
                </a>
              )}
            </div>
          </section>

          <section className="card p-5">
            <h2 className="text-2xl">Private notes</h2>
            <p className="hint mb-3">Only you see these — never the customer.</p>
            <ActionForm action={saveInternalNotes} submitLabel="Save notes" submitClass="btn btn-outline btn-sm">
              <input type="hidden" name="id" value={order.id} />
              <textarea name="notes" defaultValue={order.internalNotes} className="field" rows={3} aria-label="Private notes" placeholder="e.g. Asked for delivery after 5pm" />
            </ActionForm>
          </section>
        </div>

        <div className="space-y-5 lg:order-1">
          {order.giftNote && (
            <section className="rounded-2xl border-2 border-honey bg-honey-soft/60 p-5 sm:p-6">
              <div className="eyebrow mb-2 flex items-center gap-2">
                <Gift className="size-4" /> Gift note — write this on the card
              </div>
              <p className="font-display whitespace-pre-wrap text-2xl leading-snug sm:text-3xl">{order.giftNote}</p>
            </section>
          )}

          <section className="card p-5 sm:p-6">
            <h2 className="mb-2 text-2xl">Items</h2>
            <ul className="divide-y divide-line">
              {items.map((i) => (
                <li key={i.id} className="flex items-center gap-4 py-3">
                  <Thumb src={i.imageUrl} size={64} />
                  <div className="min-w-0 flex-1">
                    <div className="text-lg font-medium leading-snug">
                      <span className="text-burgundy">{i.quantity} ×</span> {i.name}
                    </div>
                    {i.flavors && <div className="mt-0.5 text-[0.95rem] text-muted">{i.flavors}</div>}
                  </div>
                  <div className="shrink-0 text-right tabular-nums">
                    <div className="font-medium">{money(i.lineTotal)}</div>
                    {i.quantity > 1 && <div className="text-xs text-muted">{money(i.unitPrice)} each</div>}
                  </div>
                </li>
              ))}
            </ul>
            <dl className="mt-3 space-y-1.5 border-t border-line pt-4 text-[0.95rem]">
              <div className="flex justify-between">
                <dt className="text-muted">Items</dt>
                <dd className="tabular-nums">{money(order.subtotal)}</dd>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between">
                  <dt className="text-muted">
                    Promo {order.promoCode} ({order.promoPercent}% off)
                  </dt>
                  <dd className="tabular-nums">−{money(order.discount)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-muted">{order.isPickup ? "Pickup" : "Delivery"}</dt>
                <dd className="tabular-nums">{order.deliveryFee ? money(order.deliveryFee) : hasDelivery ? "Free" : "—"}</dd>
              </div>
              <div className="flex justify-between pt-1.5 text-xl font-medium">
                <dt>Total</dt>
                <dd className="tabular-nums">{money(order.total)}</dd>
              </div>
            </dl>
            <p className="mt-3 text-sm text-muted">
              {order.paymentStatus === "paid" && <>Paid {formatDateTime(order.paidAt)}</>}
              {order.paymentStatus === "refunded" && <>Recorded as refunded</>}
              {order.paymentStatus === "unpaid" && <>Not paid</>}
              {order.stripePaymentIntent && (
                <>
                  {" · "}
                  <a href={`https://dashboard.stripe.com/payments/${order.stripePaymentIntent}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 underline underline-offset-2 hover:text-burgundy">
                    See payment in Stripe <ExternalLink className="size-3.5" />
                  </a>
                </>
              )}
            </p>
          </section>

          {order.comments && (
            <section className="card p-5 sm:p-6">
              <h2 className="mb-2 text-2xl">Customer&apos;s comments</h2>
              <p className="whitespace-pre-wrap">{order.comments}</p>
            </section>
          )}

          <section className="card p-5 sm:p-6">
            <h2 className="mb-3 text-2xl">{order.isPickup ? "Pickup" : "Delivery"}</h2>
            {!hasDelivery ? (
              <p className="text-muted">No delivery details needed — we deliver this on the customer&apos;s behalf.</p>
            ) : (
              <div className="space-y-3 text-[0.95rem]">
                {order.deliveryLabel && <p className="font-medium">{order.deliveryLabel}</p>}
                {order.institution && (
                  <p className="rounded-lg bg-honey-soft/60 px-3 py-2">
                    <span className="font-medium">Seminary / yeshiva:</span> {order.institution}
                  </p>
                )}
                {(order.recipientName || order.address) && (
                  <address className="not-italic leading-relaxed">
                    {order.recipientName && <div className="text-lg font-medium">{order.recipientName}</div>}
                    {order.address && <div>{order.address}</div>}
                    {building.length > 0 && <div>{building.join(" · ")}</div>}
                    {order.homeType === "home" && <div>Private home</div>}
                    {cityLine && <div>{cityLine}</div>}
                  </address>
                )}
                <div className="flex flex-wrap gap-2">
                  {order.recipientPhone && (
                    <a href={`tel:${order.recipientPhone.replace(/[^\d+]/g, "")}`} className="btn btn-outline btn-sm">
                      <Phone className="size-4" /> {order.recipientPhone}
                    </a>
                  )}
                  {recipientWa && order.recipientPhone !== order.customerPhone && (
                    <a href={recipientWa} target="_blank" rel="noreferrer" className="btn btn-outline btn-sm">
                      <MessageCircle className="size-4" /> WhatsApp recipient
                    </a>
                  )}
                  {order.address && !order.isPickup && (
                    <>
                      <a href={`https://waze.com/ul?q=${mapQuery}&navigate=yes`} target="_blank" rel="noreferrer" className="btn btn-outline btn-sm">
                        <MapPin className="size-4" /> Waze
                      </a>
                      <a href={`https://www.google.com/maps/search/?api=1&query=${mapQuery}`} target="_blank" rel="noreferrer" className="btn btn-outline btn-sm">
                        <MapPin className="size-4" /> Google Maps
                      </a>
                    </>
                  )}
                </div>
              </div>
            )}
          </section>

          <section className="card p-5 sm:p-6">
            <h2 className="mb-4 text-2xl">History</h2>
            <ol className="space-y-3">
              {events.map((e) => (
                <li key={e.id} className="flex gap-3 text-[0.95rem]">
                  <span className="mt-2 size-2 shrink-0 rounded-full bg-honey" />
                  <span>
                    {e.message}
                    <span className="block text-xs text-muted">
                      {formatDateTime(e.createdAt)}
                      {e.actor && e.actor !== "system" ? ` · ${e.actor === "customer" ? "customer" : e.actor}` : ""}
                    </span>
                  </span>
                </li>
              ))}
            </ol>
          </section>

          <section className="card p-5 sm:p-6">
            <h2 className="mb-3 text-2xl">More</h2>
            <div className="flex flex-wrap items-start gap-2">
              <MoreActions
                id={order.id}
                canResend={paid}
                canRefund={order.paymentStatus === "paid"}
                canDelete={order.source === "test" || order.status === "pending"}
                cancelled={order.status === "cancelled"}
              />
              {order.status !== "cancelled" && order.status !== "pending" && <CancelOrder id={order.id} paid={paid} countsStock={countsStock} />}
            </div>
            <p className="hint mt-3">Refunds are made in Stripe; “Record as refunded” just keeps a note of it here.</p>
          </section>
        </div>
      </div>
    </div>
  );
}
