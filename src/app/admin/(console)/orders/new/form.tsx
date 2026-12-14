"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { Loader2, Minus, Plus, Trash2 } from "lucide-react";
import type { Quote } from "@/lib/quote";
import { formatMoney, type Region } from "@/lib/region";
import { Thumb } from "../../../_components/bits";
import { createManualOrder, previewManualOrder } from "../actions";

export type ManualCatalog = {
  products: {
    id: number; name: string; price: number; available: boolean; flavorSlots: number; allFlavors: boolean;
    minQty: number; category: string; imageUrl: string; imageFit: string; left: number | null;
  }[];
  flavors: string[];
  delivery: { code: string; label: string; price: number; isPickup: boolean }[];
};

type Line = { key: number; productId: number; quantity: number; flavors: string[] };

const emptyDetails = {
  customerName: "", customerEmail: "", customerPhone: "", recipientName: "", recipientPhone: "", address: "", homeType: "",
  apartment: "", floor: "", entryCode: "", city: "", state: "", zip: "", institution: "", giftNote: "", comments: "",
};

export function ManualOrderForm({ catalog }: { catalog: Record<Region, ManualCatalog> }) {
  const [region, setRegion] = useState<Region>("IL");
  const [lines, setLines] = useState<Line[]>([]);
  const [pick, setPick] = useState("");
  const [delivery, setDelivery] = useState("");
  const [customLabel, setCustomLabel] = useState("");
  const [customFee, setCustomFee] = useState("");
  const [promoCode, setPromoCode] = useState("");
  const [details, setDetails] = useState(emptyDetails);
  const [internalNotes, setInternalNotes] = useState("");
  const [paid, setPaid] = useState(true);
  const [sendEmails, setSendEmails] = useState(false);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [quoting, setQuoting] = useState(false);
  const [error, setError] = useState("");
  const [saving, startSaving] = useTransition();
  const nextKey = useRef(1);

  const cat = catalog[region];
  const byId = useMemo(() => new Map(cat.products.map((p) => [p.id, p])), [cat]);
  const grouped = useMemo(() => {
    const g = new Map<string, ManualCatalog["products"]>();
    for (const p of cat.products) g.set(p.category, [...(g.get(p.category) ?? []), p]);
    return [...g.entries()];
  }, [cat]);
  const money = (n: number) => formatMoney(n, region);
  const feeMinor = Math.max(0, Math.round((Number(customFee) || 0) * 100));
  const chosenDelivery = cat.delivery.find((d) => d.code === delivery);
  const needsAddress = quote?.needsDelivery !== false && delivery !== "" && !chosenDelivery?.isPickup;

  const payload = () => ({
    region,
    lines: lines.map(({ productId, quantity, flavors }) => ({ productId, quantity, flavors })),
    delivery,
    customLabel,
    customFee: feeMinor,
    promoCode,
  });

  // Ask the server for prices whenever the order changes.
  const signature = JSON.stringify(payload());
  useEffect(() => {
    if (!lines.length) {
      setQuote(null);
      return;
    }
    let stale = false;
    setQuoting(true);
    const t = setTimeout(async () => {
      try {
        const q = await previewManualOrder(JSON.parse(signature));
        if (!stale) setQuote(q);
      } finally {
        if (!stale) setQuoting(false);
      }
    }, 350);
    return () => {
      stale = true;
      clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);

  function switchRegion(next: Region) {
    if (next === region) return;
    if (lines.length && !window.confirm("Switching shop clears the products you've added. Continue?")) return;
    setRegion(next);
    setLines([]);
    setDelivery("");
    setQuote(null);
  }
  function addProduct(id: number) {
    const p = byId.get(id);
    if (!p) return;
    setLines((l) => [
      ...l,
      { key: nextKey.current++, productId: id, quantity: Math.max(1, p.minQty), flavors: p.allFlavors ? [] : Array(p.flavorSlots).fill(cat.flavors[0] ?? "") },
    ]);
    setPick("");
  }
  const patchLine = (key: number, patch: Partial<Line>) => setLines((l) => l.map((x) => (x.key === key ? { ...x, ...patch } : x)));
  const set = (k: keyof typeof emptyDetails) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setDetails((d) => ({ ...d, [k]: e.target.value }));

  function submit() {
    setError("");
    if (!lines.length) return setError("Add at least one product.");
    if (!details.customerName.trim()) return setError("Please enter the customer's name.");
    startSaving(async () => {
      const result = await createManualOrder({ ...payload(), details, internalNotes, paid, sendEmails: paid && sendEmails });
      if (result && !result.ok) setError(result.message ?? "That didn't work. Please check the form.");
    });
  }

  const problemFor = (index: number) => quote?.lines[index]?.problem ?? null;

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_21rem]">
      <div className="space-y-5">
        <section className="card p-5 sm:p-6">
          <h2 className="mb-3 text-2xl">1. Which shop?</h2>
          <div className="grid grid-cols-2 gap-2">
            {(["IL", "US"] as Region[]).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => switchRegion(r)}
                aria-pressed={region === r}
                className={`min-h-12 rounded-xl border px-4 text-left font-medium ${region === r ? "border-burgundy bg-burgundy-soft text-burgundy" : "border-line bg-white hover:border-burgundy"}`}
              >
                {r === "IL" ? "Israel (₪)" : "USA ($)"}
              </button>
            ))}
          </div>
        </section>

        <section className="card p-5 sm:p-6">
          <h2 className="mb-3 text-2xl">2. What are they ordering?</h2>
          {lines.length > 0 && (
            <ul className="mb-4 divide-y divide-line">
              {lines.map((line, index) => {
                const p = byId.get(line.productId)!;
                const problem = problemFor(index);
                return (
                  <li key={line.key} className="py-4 first:pt-0">
                    <div className="flex items-center gap-3">
                      <Thumb src={p.imageUrl} fit={p.imageFit} size={52} />
                      <div className="min-w-0 flex-1">
                        <div className="font-medium leading-snug">{p.name}</div>
                        <div className="text-sm text-muted">
                          {money(p.price)} each{p.minQty > 1 ? ` · minimum ${p.minQty}` : ""}
                          {p.left != null ? ` · ${p.left} in stock` : ""}
                        </div>
                      </div>
                      <button type="button" aria-label={`Remove ${p.name}`} onClick={() => setLines((l) => l.filter((x) => x.key !== line.key))} className="flex size-11 shrink-0 items-center justify-center rounded-full text-muted hover:bg-sand hover:text-[#a12626]">
                        <Trash2 className="size-5" />
                      </button>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-3">
                      <div className="inline-flex items-center rounded-full border border-line bg-white">
                        <button type="button" aria-label="One less" className="flex size-11 items-center justify-center" onClick={() => patchLine(line.key, { quantity: Math.max(1, line.quantity - 1) })}>
                          <Minus className="size-4" />
                        </button>
                        <input
                          aria-label="Quantity"
                          inputMode="numeric"
                          value={line.quantity}
                          onChange={(e) => patchLine(line.key, { quantity: Math.min(500, Math.max(1, Number(e.target.value.replace(/\D/g, "")) || 1)) })}
                          className="w-12 bg-transparent text-center text-lg font-medium outline-none"
                        />
                        <button type="button" aria-label="One more" className="flex size-11 items-center justify-center" onClick={() => patchLine(line.key, { quantity: Math.min(500, line.quantity + 1) })}>
                          <Plus className="size-4" />
                        </button>
                      </div>
                      <span className="font-medium tabular-nums">{money(p.price * line.quantity)}</span>
                      {problem && <span className="badge badge-red">{problem}</span>}
                    </div>
                    {p.allFlavors && <p className="hint mt-2">Includes every flavor.</p>}
                    {!p.allFlavors && p.flavorSlots > 0 && (
                      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                        {line.flavors.map((f, fi) => (
                          <select
                            key={fi}
                            aria-label={`Flavor ${fi + 1}`}
                            value={f}
                            onChange={(e) => patchLine(line.key, { flavors: line.flavors.map((x, xi) => (xi === fi ? e.target.value : x)) })}
                            className="field"
                          >
                            {cat.flavors.map((name) => (
                              <option key={name}>{name}</option>
                            ))}
                          </select>
                        ))}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          <label className="label" htmlFor="add-product">{lines.length ? "Add another product" : "Add a product"}</label>
          <select id="add-product" className="field" value={pick} onChange={(e) => addProduct(Number(e.target.value))}>
            <option value="">Choose…</option>
            {grouped.map(([name, list]) => (
              <optgroup key={name} label={name}>
                {list.map((p) => (
                  <option key={p.id} value={p.id} disabled={!p.available}>
                    {p.name} — {money(p.price)}
                    {!p.available ? " (sold out)" : ""}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
          <div className="mt-4 max-w-xs">
            <label className="label" htmlFor="promo">Promo code (optional)</label>
            <input id="promo" className="field" value={promoCode} onChange={(e) => setPromoCode(e.target.value)} autoCapitalize="characters" />
            {quote?.promoError && promoCode && <p className="mt-1 text-sm text-[#a12626]">{quote.promoError}</p>}
          </div>
        </section>

        <section className="card p-5 sm:p-6">
          <h2 className="mb-3 text-2xl">3. Who is it from?</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="label" htmlFor="cn">Customer&apos;s name *</label>
              <input id="cn" className="field" value={details.customerName} onChange={set("customerName")} autoComplete="off" />
            </div>
            <div>
              <label className="label" htmlFor="cp">Phone</label>
              <input id="cp" type="tel" className="field" value={details.customerPhone} onChange={set("customerPhone")} autoComplete="off" />
            </div>
            <div>
              <label className="label" htmlFor="ce">Email</label>
              <input id="ce" type="email" className="field" value={details.customerEmail} onChange={set("customerEmail")} autoComplete="off" />
            </div>
          </div>
        </section>

        {quote?.needsDelivery !== false && (
          <section className="card p-5 sm:p-6">
            <h2 className="mb-3 text-2xl">4. Delivery or pickup</h2>
            <div className="space-y-2">
              {cat.delivery.map((d) => (
                <label key={d.code} className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border px-4 py-2.5 ${delivery === d.code ? "border-burgundy bg-burgundy-soft" : "border-line bg-white"}`}>
                  <input type="radio" name="delivery" className="size-5 accent-burgundy" checked={delivery === d.code} onChange={() => setDelivery(d.code)} />
                  <span className="flex-1 text-[0.95rem] leading-snug">{d.label}</span>
                  <span className="shrink-0 font-medium tabular-nums">{d.price ? money(d.price) : "Free"}</span>
                </label>
              ))}
              <label className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border px-4 py-2.5 ${delivery === "custom" ? "border-burgundy bg-burgundy-soft" : "border-line bg-white"}`}>
                <input type="radio" name="delivery" className="size-5 accent-burgundy" checked={delivery === "custom"} onChange={() => setDelivery("custom")} />
                <span className="flex-1 text-[0.95rem] leading-snug">Somewhere else — a price I agreed with the customer</span>
              </label>
            </div>
            {delivery === "custom" && (
              <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_9rem]">
                <div>
                  <label className="label" htmlFor="cl">Where to</label>
                  <input id="cl" className="field" value={customLabel} onChange={(e) => setCustomLabel(e.target.value)} placeholder="e.g. Delivery to Haifa" />
                </div>
                <div>
                  <label className="label" htmlFor="cf">Delivery price ({region === "US" ? "$" : "₪"})</label>
                  <input id="cf" className="field" inputMode="decimal" value={customFee} onChange={(e) => setCustomFee(e.target.value.replace(/[^\d.]/g, ""))} placeholder="0" />
                </div>
              </div>
            )}

            {needsAddress && (
              <div className="mt-5 grid gap-4 border-t border-line pt-5 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="rn">Recipient&apos;s name</label>
                  <input id="rn" className="field" value={details.recipientName} onChange={set("recipientName")} autoComplete="off" />
                </div>
                <div>
                  <label className="label" htmlFor="rp">Recipient&apos;s phone</label>
                  <input id="rp" type="tel" className="field" value={details.recipientPhone} onChange={set("recipientPhone")} autoComplete="off" />
                </div>
                <div className="sm:col-span-2">
                  <label className="label" htmlFor="ad">Street and number</label>
                  <input id="ad" className="field" value={details.address} onChange={set("address")} autoComplete="off" />
                </div>
                {region === "IL" && (
                  <>
                    <div className="grid grid-cols-3 gap-3 sm:col-span-2">
                      <div>
                        <label className="label" htmlFor="ap">Apartment</label>
                        <input id="ap" className="field" value={details.apartment} onChange={set("apartment")} />
                      </div>
                      <div>
                        <label className="label" htmlFor="fl">Floor</label>
                        <input id="fl" className="field" value={details.floor} onChange={set("floor")} />
                      </div>
                      <div>
                        <label className="label" htmlFor="ec">Entry code</label>
                        <input id="ec" className="field" value={details.entryCode} onChange={set("entryCode")} />
                      </div>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="label" htmlFor="in">Seminary / yeshiva (if any)</label>
                      <input id="in" className="field" value={details.institution} onChange={set("institution")} />
                    </div>
                  </>
                )}
                <div>
                  <label className="label" htmlFor="ci">City</label>
                  <input id="ci" className="field" value={details.city} onChange={set("city")} autoComplete="off" />
                </div>
                {region === "US" && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="label" htmlFor="st">State</label>
                      <input id="st" className="field" value={details.state} onChange={set("state")} />
                    </div>
                    <div>
                      <label className="label" htmlFor="zp">Zip</label>
                      <input id="zp" className="field" value={details.zip} onChange={set("zip")} />
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        <section className="card p-5 sm:p-6">
          <h2 className="mb-3 text-2xl">5. Notes</h2>
          <div className="space-y-4">
            <div>
              <label className="label" htmlFor="gn">Gift note (goes on the card)</label>
              <textarea id="gn" className="field" rows={3} value={details.giftNote} onChange={set("giftNote")} maxLength={1000} />
            </div>
            <div>
              <label className="label" htmlFor="cm">Customer&apos;s requests</label>
              <textarea id="cm" className="field" rows={2} value={details.comments} onChange={set("comments")} maxLength={1000} />
            </div>
            <div>
              <label className="label" htmlFor="nt">Private notes (only you see these)</label>
              <textarea id="nt" className="field" rows={2} value={internalNotes} onChange={(e) => setInternalNotes(e.target.value)} />
            </div>
          </div>
        </section>
      </div>

      <aside className="card p-5 lg:sticky lg:top-6">
        <h2 className="mb-3 flex items-center gap-2 text-2xl">
          Summary {quoting && <Loader2 className="size-4 animate-spin text-muted" />}
        </h2>
        {!quote ? (
          <p className="text-muted">Add a product to see the total.</p>
        ) : (
          <dl className="space-y-1.5 text-[0.95rem]">
            <div className="flex justify-between">
              <dt className="text-muted">Items ({quote.itemCount})</dt>
              <dd className="tabular-nums">{money(quote.subtotal)}</dd>
            </div>
            {quote.discount > 0 && (
              <div className="flex justify-between">
                <dt className="text-muted">Promo {quote.promo?.percent}% off</dt>
                <dd className="tabular-nums">−{money(quote.discount)}</dd>
              </div>
            )}
            {quote.needsDelivery && (
              <div className="flex justify-between">
                <dt className="text-muted">{quote.delivery?.isPickup ? "Pickup" : "Delivery"}</dt>
                <dd className="tabular-nums">{quote.delivery ? (quote.deliveryFee ? money(quote.deliveryFee) : "Free") : "choose below"}</dd>
              </div>
            )}
            <div className="flex justify-between border-t border-line pt-2 text-xl font-medium">
              <dt>Total</dt>
              <dd className="tabular-nums">{money(quote.total)}</dd>
            </div>
          </dl>
        )}

        <div className="mt-5 space-y-2 border-t border-line pt-4">
          <label className="flex cursor-pointer items-start gap-2.5">
            <input type="radio" name="paid" className="mt-0.5 size-5 accent-burgundy" checked={paid} onChange={() => setPaid(true)} />
            <span className="text-[0.95rem]">
              <span className="font-medium">Already paid</span>
              <span className="hint block">Cash, Bit or bank transfer</span>
            </span>
          </label>
          <label className="flex cursor-pointer items-start gap-2.5">
            <input type="radio" name="paid" className="mt-0.5 size-5 accent-burgundy" checked={!paid} onChange={() => setPaid(false)} />
            <span className="text-[0.95rem]">
              <span className="font-medium">Not paid yet</span>
              <span className="hint block">You can mark it paid later</span>
            </span>
          </label>
          {paid && details.customerEmail && (
            <label className="flex cursor-pointer items-start gap-2.5 pt-1 text-sm">
              <input type="checkbox" className="mt-0.5 size-5 accent-burgundy" checked={sendEmails} onChange={(e) => setSendEmails(e.target.checked)} />
              <span>Email the customer a confirmation</span>
            </label>
          )}
        </div>

        {error && (
          <p className="mt-4 rounded-lg bg-[#fbeaea] px-3 py-2 text-sm font-medium text-[#a12626]" role="alert">
            {error}
          </p>
        )}
        <button type="button" onClick={submit} disabled={saving || !lines.length} className="btn btn-primary btn-lg mt-4 w-full">
          {saving && <Loader2 className="size-5 animate-spin" />}
          Save order
        </button>
      </aside>
    </div>
  );
}
