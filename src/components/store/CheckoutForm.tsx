"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { AlertCircle, ArrowLeft, Check, Loader2, Lock, MessageCircle, Trash2 } from "lucide-react";
import clsx from "clsx";
import type { ShopDelivery } from "@/lib/catalog";
import type { Quote } from "@/lib/quote";
import { formatMoney, regionInfo } from "@/lib/region";
import { quoteAction } from "@/lib/store-actions";
import { Photo } from "./Photo";
import { Qty } from "./Qty";
import { useStore } from "./StoreProvider";

type Props = {
  deliveries: ShopDelivery[];
  checkoutEnabled: boolean;
  closedMessage: string;
  note: string;
  hasPromos: boolean;
  practiceMode: boolean;
  canceled: boolean;
};

const emptyDetails = {
  customerName: "",
  customerEmail: "",
  customerPhone: "",
  recipientName: "",
  recipientPhone: "",
  address: "",
  homeType: "",
  apartment: "",
  floor: "",
  entryCode: "",
  city: "",
  state: "",
  zip: "",
  institution: "",
  giftNote: "",
  comments: "",
};
type DetailKey = keyof typeof emptyDetails;

export function CheckoutForm({ deliveries, checkoutEnabled, closedMessage, note, hasPromos, practiceMode, canceled }: Props) {
  const { region, items, ready, setQuantity, remove, sync } = useStore();
  const info = regionInfo[region];
  const money = (n: number) => formatMoney(n, region);

  const [details, setDetails] = useState(emptyDetails);
  const [deliveryCode, setDeliveryCode] = useState<string | null>(null);
  const [townsConfirmed, setTownsConfirmed] = useState(false);
  const [isInstitution, setIsInstitution] = useState(false);
  const [promoInput, setPromoInput] = useState("");
  const [promoCode, setPromoCode] = useState<string | null>(null);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [quoting, setQuoting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  const chosen = deliveries.find((d) => d.code === deliveryCode) ?? null;
  const payableDelivery = chosen && !chosen.whatsappOnly && (chosen.towns.length === 0 || townsConfirmed) ? chosen : null;

  // The server is the source of truth for every price on this page.
  const linesKey = useMemo(() => JSON.stringify(items.map((i) => [i.productId, i.quantity, i.flavors])), [items]);
  useEffect(() => {
    if (!ready) return;
    if (!items.length) {
      setQuote(null);
      return;
    }
    let stale = false;
    setQuoting(true);
    const timer = setTimeout(async () => {
      try {
        const q = await quoteAction({
          lines: items.map((i) => ({ productId: i.productId, quantity: i.quantity, flavors: i.flavors })),
          deliveryCode: payableDelivery?.code ?? null,
          promoCode,
        });
        if (stale) return;
        setQuote(q);
        sync(q.lines.map((l) => ({ productId: l.productId, price: l.unitPrice, name: l.name, maxQty: l.maxQty })));
      } finally {
        if (!stale) setQuoting(false);
      }
    }, 250);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [linesKey, payableDelivery?.code, promoCode, ready]); // eslint-disable-line react-hooks/exhaustive-deps

  const needsDelivery = quote?.needsDelivery ?? true;
  const needsAddress = needsDelivery && payableDelivery != null && !payableDelivery.isPickup;

  function set(key: DetailKey, value: string) {
    setDetails((d) => ({ ...d, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: "" }));
    if (formError) setFormError(null);
  }

  function input(key: DetailKey, label: string, opts: { type?: string; autoComplete?: string; hint?: string; optional?: boolean; inputMode?: "tel" | "email" | "text" | "numeric" } = {}) {
    const error = errors[key];
    return (
      <div>
        <label className="label" htmlFor={key}>
          {label} {opts.optional ? <span className="font-normal text-muted">(optional)</span> : null}
        </label>
        <input
          id={key}
          name={key}
          type={opts.type ?? "text"}
          inputMode={opts.inputMode}
          autoComplete={opts.autoComplete}
          className="field"
          value={details[key]}
          onChange={(e) => set(key, e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${key}-error` : undefined}
        />
        {error ? (
          <p id={`${key}-error`} className="mt-1 text-sm text-[#b23a2c]">
            {error}
          </p>
        ) : opts.hint ? (
          <p className="hint">{opts.hint}</p>
        ) : null}
      </div>
    );
  }

  function validate(): Record<string, string> {
    const e: Record<string, string> = {};
    const need = (k: DetailKey, m: string) => {
      if (!details[k].trim()) e[k] = m;
    };
    need("customerName", "Please enter your full name");
    if (!/^\S+@\S+\.\S+$/.test(details.customerEmail.trim())) e.customerEmail = "Please enter a valid email";
    need("customerPhone", "Please enter your phone number");
    if (needsDelivery && !chosen) e.delivery = "Please choose a delivery option";
    else if (needsDelivery && chosen && chosen.towns.length > 0 && !townsConfirmed) e.delivery = "Please confirm your town is on the list";
    if (needsAddress) {
      need("recipientName", "Who is this going to?");
      need("address", "Please enter the street and number");
      need("city", "Please enter the city");
      need("recipientPhone", `A local ${region === "US" ? "American" : "Israeli"} phone number`);
      if (region === "US") {
        need("state", "Please enter the state");
        need("zip", "Please enter the zip code");
      } else if (isInstitution) {
        need("institution", "Please enter the name of the seminary / yeshiva");
      } else {
        need("homeType", "Building or private home?");
        if (details.homeType === "building") need("apartment", "Please enter the apartment number");
      }
    }
    return e;
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setFormError(null);
    const found = validate();
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) {
      setFormError("Almost there — please check the highlighted fields.");
      const el = formRef.current?.querySelector<HTMLElement>(first === "delivery" ? "#delivery-section" : `#${first}`);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
      if (first !== "delivery") el?.focus({ preventScroll: true });
      return;
    }
    setSubmitting(true);
    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lines: items.map((i) => ({ productId: i.productId, quantity: i.quantity, flavors: i.flavors })),
          deliveryCode: payableDelivery?.code ?? null,
          promoCode,
          isInstitution,
          details,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.url) {
        if (data.fields) setErrors(data.fields);
        setFormError(data.error || "Something went wrong. Please try again.");
        setSubmitting(false);
        return;
      }
      window.location.assign(data.url);
    } catch {
      setFormError("We couldn't reach the server. Please check your connection and try again.");
      setSubmitting(false);
    }
  }

  if (!ready) {
    return (
      <div className="grid place-items-center py-32 text-muted">
        <Loader2 className="animate-spin" />
      </div>
    );
  }
  if (!items.length) {
    return (
      <div className="card mx-auto mt-10 max-w-xl px-6 py-16 text-center">
        <p className="font-display text-4xl">Your cart is empty</p>
        <p className="mt-2 text-muted">Add something sweet and come right back.</p>
        <Link href="/shop/honey-jars" className="btn btn-primary btn-lg mt-6">
          Shop the honeys
        </Link>
      </div>
    );
  }

  const step = (n: number, title: string) => (
    <h2 className="flex items-center gap-3 text-3xl">
      <span className="grid h-8 w-8 place-items-center rounded-full bg-burgundy font-sans text-sm font-medium text-paper">{n}</span>
      {title}
    </h2>
  );
  let n = 0;
  const lineProblems = quote?.lines.filter((l) => l.problem) ?? [];

  return (
    <form ref={formRef} onSubmit={submit} noValidate className="mt-8 grid gap-10 lg:grid-cols-[1fr_26rem] lg:gap-14">
      <div className="space-y-12">
        {canceled ? (
          <p className="flex items-start gap-3 rounded-2xl border border-honey-soft bg-honey-soft/40 px-5 py-4 text-[15px]">
            <AlertCircle size={18} className="mt-0.5 shrink-0 text-honey-deep" />
            Your payment wasn't completed and you haven't been charged. Your cart is still here whenever you're ready.
          </p>
        ) : null}

        <section>
          {step(++n, "Your details")}
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">{input("customerName", "Full name", { autoComplete: "name" })}</div>
            {input("customerEmail", "Email", { type: "email", inputMode: "email", autoComplete: "email", hint: "For your order confirmation. Check spam if you don't see it." })}
            {input("customerPhone", "Phone", { type: "tel", inputMode: "tel", autoComplete: "tel" })}
          </div>
        </section>

        {needsDelivery ? (
          <section id="delivery-section">
            {step(++n, "Delivery")}
            <fieldset className="mt-5 space-y-2.5" aria-describedby={errors.delivery ? "delivery-error" : undefined}>
              <legend className="sr-only">Choose a delivery option</legend>
              {deliveries.map((d) => {
                const selected = d.code === deliveryCode;
                return (
                  <div key={d.code} className={clsx("rounded-2xl border bg-paper transition", selected ? "border-burgundy shadow-soft" : "border-line hover:border-burgundy/50")}>
                    <label className="flex cursor-pointer items-start gap-3.5 px-4 py-4">
                      <input
                        type="radio"
                        name="delivery"
                        className="mt-1 h-4 w-4 accent-burgundy"
                        checked={selected}
                        onChange={() => {
                          setDeliveryCode(d.code);
                          setTownsConfirmed(false);
                          setErrors((e) => ({ ...e, delivery: "" }));
                          setFormError(null);
                        }}
                      />
                      <span className="flex-1 text-[15px] leading-snug">{d.label}</span>
                      <span className="shrink-0 font-medium tabular-nums">{d.whatsappOnly ? "" : d.price === 0 ? "Free" : money(d.price)}</span>
                    </label>
                    {selected && d.whatsappOnly ? (
                      <div className="border-t border-line px-4 py-4">
                        <p className="text-[15px] text-muted">We'd love to get it to you. Message us and we'll work out a delivery price together.</p>
                        <a href={info.whatsapp} target="_blank" rel="noopener noreferrer" className="btn btn-outline btn-sm mt-3">
                          <MessageCircle size={16} /> Contact us on WhatsApp
                        </a>
                      </div>
                    ) : null}
                    {selected && d.towns.length > 0 ? (
                      <div className="border-t border-line px-4 py-4">
                        <p className="text-sm text-muted">This rate covers:</p>
                        <ul className="mt-2 flex flex-wrap gap-1.5">
                          {d.towns.map((t) => (
                            <li key={t} className="badge">
                              {t}
                            </li>
                          ))}
                        </ul>
                        <label className="mt-4 flex cursor-pointer items-center gap-3 text-[15px]">
                          <input type="checkbox" className="h-5 w-5 accent-burgundy" checked={townsConfirmed} onChange={(e) => setTownsConfirmed(e.target.checked)} />
                          Yes, my town is on this list
                        </label>
                        {!townsConfirmed ? (
                          <p className="mt-2 text-sm text-muted">
                            Not listed?{" "}
                            <a href={info.whatsapp} target="_blank" rel="noopener noreferrer" className="text-burgundy underline underline-offset-4">
                              Message us on WhatsApp
                            </a>{" "}
                            to arrange delivery.
                          </p>
                        ) : null}
                      </div>
                    ) : null}
                    {selected && d.note && !d.whatsappOnly ? <p className="border-t border-line px-4 py-3 text-sm text-muted">{d.note}</p> : null}
                  </div>
                );
              })}
              {errors.delivery ? (
                <p id="delivery-error" className="text-sm text-[#b23a2c]">
                  {errors.delivery}
                </p>
              ) : null}
            </fieldset>

            {needsAddress ? (
              <div className="mt-8">
                <h3 className="text-2xl">Where is it going?</h3>
                <label className="mt-4 flex cursor-pointer items-center gap-3 text-[15px]">
                  <input type="checkbox" className="h-5 w-5 accent-burgundy" checked={isInstitution} onChange={(e) => setIsInstitution(e.target.checked)} />
                  This is going to a seminary / yeshiva
                </label>
                {isInstitution ? (
                  <div className="mt-4 rounded-2xl bg-sand p-4">
                    {input("institution", "Name of seminary / yeshiva")}
                    <p className="mt-3 text-sm text-ink/75">
                      <strong>Please note:</strong> if the student is unreachable, packages are delivered to the school's office, reception or guard, or given to a
                      fellow student. We cannot accept responsibility once the package has been delivered to the institution.
                    </p>
                  </div>
                ) : null}
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">{input("recipientName", "Recipient's first & last name")}</div>
                  <div className="sm:col-span-2">{input("address", "Street name and number", { autoComplete: "address-line1" })}</div>
                  {region === "IL" && !isInstitution ? (
                    <div className="sm:col-span-2">
                      <span className="label" id="homeType">
                        Building or private home?
                      </span>
                      <div className="flex gap-2.5" role="radiogroup" aria-labelledby="homeType">
                        {[
                          ["building", "Building"],
                          ["home", "Private home"],
                        ].map(([value, label]) => (
                          <button
                            key={value}
                            type="button"
                            role="radio"
                            aria-checked={details.homeType === value}
                            onClick={() => set("homeType", value)}
                            className={clsx("btn flex-1", details.homeType === value ? "btn-primary" : "btn-outline")}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                      {errors.homeType ? <p className="mt-1 text-sm text-[#b23a2c]">{errors.homeType}</p> : null}
                    </div>
                  ) : null}
                  {region === "IL" && !isInstitution && details.homeType === "building" ? (
                    <>
                      {input("apartment", "Apartment number")}
                      {input("floor", "Floor", { optional: true })}
                      <div className="sm:col-span-2">
                        {input("entryCode", "Building entry code", { optional: true, hint: "Without a code we may not be able to get in, and can't be responsible for the delivery." })}
                      </div>
                    </>
                  ) : null}
                  {input("city", "City", { autoComplete: "address-level2" })}
                  {region === "US" ? (
                    <>
                      {input("state", "State", { autoComplete: "address-level1" })}
                      {input("zip", "Zip code", { autoComplete: "postal-code", inputMode: "numeric" })}
                    </>
                  ) : null}
                  <div className={region === "US" ? "" : "sm:col-span-1"}>
                    {input("recipientPhone", "Recipient's phone", { type: "tel", inputMode: "tel", hint: `Must be a local ${region === "US" ? "American" : "Israeli"} number.` })}
                  </div>
                </div>
                <p className="mt-4 text-sm text-muted">
                  Delivering within {info.name}. For {region === "US" ? "Israel" : "the USA"}, switch shops at the top of the page.
                </p>
              </div>
            ) : null}
          </section>
        ) : (
          <p className="rounded-2xl bg-sand px-5 py-4 text-[15px]">No delivery details needed — we'll deliver this on your behalf.</p>
        )}

        <section>
          {step(++n, "Finishing touches")}
          <div className="mt-5 space-y-4">
            <div>
              <label className="label" htmlFor="giftNote">
                Gift note <span className="font-normal text-muted">(optional)</span>
              </label>
              <textarea id="giftNote" className="field" rows={3} maxLength={400} value={details.giftNote} onChange={(e) => set("giftNote", e.target.value)} placeholder="We'll write your message on a card and include it with the gift." />
              <p className="hint text-right tabular-nums">{details.giftNote.length}/400</p>
            </div>
            <div>
              <label className="label" htmlFor="comments">
                Comments for us <span className="font-normal text-muted">(optional)</span>
              </label>
              <textarea id="comments" className="field" rows={2} maxLength={400} value={details.comments} onChange={(e) => set("comments", e.target.value)} />
            </div>
          </div>
        </section>
      </div>

      {/* Summary */}
      <aside className="lg:sticky lg:top-28 lg:self-start">
        <div className="card overflow-hidden shadow-soft">
          <div className="px-6 pt-6">
            <h2 className="text-3xl">Your order</h2>
          </div>
          <ul className="divide-y divide-line px-6">
            {items.map((item) => {
              const q = quote?.lines.find((l) => l.productId === item.productId && l.quantity === item.quantity);
              return (
                <li key={item.key} className="flex gap-3.5 py-4">
                  <Photo src={item.imageUrl} alt="" fit={item.imageFit} sizes="64px" className="h-20 w-16 shrink-0 rounded-lg" />
                  <div className="min-w-0 flex-1">
                    <div className="flex justify-between gap-2">
                      <p className="font-display text-lg leading-tight">{item.name}</p>
                      <p className="shrink-0 font-medium tabular-nums">{money(item.price * item.quantity)}</p>
                    </div>
                    {item.flavors.length ? <p className="text-[13px] leading-snug text-muted">{item.flavors.join(", ")}</p> : null}
                    {q?.problem ? <p className="mt-1 text-sm font-medium text-[#b23a2c]">{q.problem}</p> : null}
                    <div className="mt-2 flex items-center justify-between">
                      <Qty small value={item.quantity} min={item.minQty} max={item.maxQty} onChange={(v) => setQuantity(item.key, v)} />
                      <button type="button" onClick={() => remove(item.key)} className="grid h-8 w-8 place-items-center rounded-full text-muted hover:bg-sand hover:text-burgundy" aria-label={`Remove ${item.name}`}>
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>

          {hasPromos ? (
            <div className="border-t border-line px-6 py-4">
              {quote?.promo ? (
                <p className="flex items-center justify-between gap-2 text-sm">
                  <span className="flex items-center gap-2 text-leaf">
                    <Check size={16} /> {quote.promo.code} — {quote.promo.percent}% off
                  </span>
                  <button type="button" className="text-muted underline" onClick={() => { setPromoCode(null); setPromoInput(""); }}>
                    Remove
                  </button>
                </p>
              ) : (
                <>
                  <div className="flex gap-2">
                    <input aria-label="Promo code" className="field !min-h-10 py-1.5" placeholder="Promo code" value={promoInput} onChange={(e) => setPromoInput(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); setPromoCode(promoInput.trim() || null); } }} />
                    <button type="button" className="btn btn-outline btn-sm !min-h-10" onClick={() => setPromoCode(promoInput.trim() || null)}>
                      Apply
                    </button>
                  </div>
                  {promoCode && quote?.promoError ? <p className="mt-2 text-sm text-[#b23a2c]">{quote.promoError}</p> : null}
                </>
              )}
            </div>
          ) : null}

          <dl className={clsx("space-y-2 border-t border-line px-6 py-5 text-[15px] transition-opacity", quoting && "opacity-50")}>
            <div className="flex justify-between">
              <dt className="text-muted">Subtotal</dt>
              <dd className="tabular-nums">{money(quote?.subtotal ?? items.reduce((s, i) => s + i.price * i.quantity, 0))}</dd>
            </div>
            {quote?.discount ? (
              <div className="flex justify-between text-leaf">
                <dt>Promo ({quote.promo?.percent}% off)</dt>
                <dd className="tabular-nums">−{money(quote.discount)}</dd>
              </div>
            ) : null}
            {needsDelivery ? (
              <div className="flex justify-between">
                <dt className="text-muted">{payableDelivery?.isPickup ? "Pickup" : "Delivery"}</dt>
                <dd className="tabular-nums">{payableDelivery ? (payableDelivery.price ? money(payableDelivery.price) : "Free") : <span className="text-muted">Choose an option</span>}</dd>
              </div>
            ) : null}
            <div className="flex items-baseline justify-between border-t border-line pt-3">
              <dt className="font-medium">Total</dt>
              <dd className="font-display text-4xl tabular-nums">{money(quote?.total ?? 0)}</dd>
            </div>
          </dl>

          <div className="bg-sand/60 px-6 pb-6 pt-5">
            {formError ? (
              <p role="alert" className="mb-3 flex items-start gap-2 text-sm text-[#b23a2c]">
                <AlertCircle size={16} className="mt-0.5 shrink-0" /> {formError}
              </p>
            ) : null}
            {checkoutEnabled ? (
              <>
                <button type="submit" className="btn btn-primary btn-lg w-full" disabled={submitting || lineProblems.length > 0}>
                  {submitting ? <Loader2 size={18} className="animate-spin" /> : <Lock size={16} />}
                  {submitting ? "One moment…" : practiceMode ? "Place practice order" : "Continue to payment"}
                </button>
                <p className="mt-3 text-center text-[13px] text-muted">
                  {practiceMode ? "Preview mode — no card needed, nothing is charged." : "Secure card payment by Stripe."}
                </p>
              </>
            ) : (
              <div className="text-center">
                <p className="text-[15px]">{closedMessage}</p>
                <a href={info.whatsapp} target="_blank" rel="noopener noreferrer" className="btn btn-primary mt-4 w-full">
                  <MessageCircle size={17} /> Order on WhatsApp
                </a>
              </div>
            )}
          </div>
        </div>
        <p className="mt-4 px-2 text-[13px] leading-relaxed text-muted">{note} Invoices / tax receipts are not available; you'll receive an email confirmation with your order details.</p>
        <Link href="/shop/honey-jars" className="mt-4 inline-flex items-center gap-2 px-2 text-sm text-ink hover:text-burgundy">
          <ArrowLeft size={15} /> Continue shopping
        </Link>
      </aside>
    </form>
  );
}
