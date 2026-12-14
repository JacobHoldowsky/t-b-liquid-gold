"use client";

import { useState } from "react";
import { ImagePlus } from "lucide-react";
import type { Product } from "@/db/schema";
import { moneyInput, slugify } from "@/lib/admin/format";
import { ActionForm, CheckRow } from "../../_components/ui";
import { saveProduct } from "./actions";

type Cat = { id: number; name: string };

function RegionPanel({ code, title, symbol, p }: { code: "IL" | "US"; title: string; symbol: string; p: Partial<Product> }) {
  const us = code === "US";
  const stock = us ? p.stockUS : p.stockIL;
  const [active, setActive] = useState(Boolean(us ? p.activeUS : p.activeIL));
  const [counted, setCounted] = useState(stock != null);
  return (
    <fieldset className={`rounded-2xl border p-4 sm:p-5 ${active ? "border-line bg-white" : "border-dashed border-line bg-sand/40"}`}>
      <legend className="font-display px-2 text-2xl">{title}</legend>
      <CheckRow name={`active${code}`} defaultChecked={active} onChange={setActive} label={`Sell in ${title}`} hint={active ? "Customers in this shop can see it." : "Hidden from this shop."} />
      <div className={active ? "mt-3 space-y-3" : "mt-3 space-y-3 opacity-60"}>
        <div>
          <label className="label" htmlFor={`price${code}`}>Price ({symbol})</label>
          <div className="relative max-w-[12rem]">
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted">{symbol}</span>
            <input id={`price${code}`} name={`price${code}`} inputMode="decimal" defaultValue={moneyInput(us ? p.priceUS : p.priceIL)} className="field pl-8" placeholder="0" />
          </div>
        </div>
        <CheckRow name={`soldOut${code}`} defaultChecked={Boolean(us ? p.soldOutUS : p.soldOutIL)} label="Sold out" hint="Stays on the site, marked “Sold out”." />
        <CheckRow name={`count${code}`} defaultChecked={counted} onChange={setCounted} label="Count how many I have" hint="Goes down by itself with each order and shows “Sold out” at zero." />
        {counted && (
          <div>
            <label className="label" htmlFor={`stock${code}`}>How many in stock</label>
            <input id={`stock${code}`} name={`stock${code}`} type="number" min={0} inputMode="numeric" defaultValue={stock ?? 0} className="field max-w-[8rem]" />
          </div>
        )}
      </div>
    </fieldset>
  );
}

export function ProductForm({ product, categories }: { product?: Product; categories: Cat[] }) {
  const p: Partial<Product> = product ?? { activeIL: true, activeUS: false, needsDelivery: true, minQty: 1, lowStockAt: 5, imageFit: "contain" };
  const [preview, setPreview] = useState(p.imageUrl ?? "");
  const [fit, setFit] = useState(p.imageFit === "cover" ? "cover" : "contain");
  const [allFlavors, setAllFlavors] = useState(Boolean(p.allFlavors));
  const [name, setName] = useState(p.name ?? "");

  return (
    <ActionForm
      action={saveProduct}
      submitLabel={product ? "Save changes" : "Add product"}
      submitClass="btn btn-primary btn-lg"
      className="space-y-5 [&>div:last-child]:sticky [&>div:last-child]:bottom-20 [&>div:last-child]:z-10 [&>div:last-child]:rounded-2xl [&>div:last-child]:border [&>div:last-child]:border-line [&>div:last-child]:bg-paper/95 [&>div:last-child]:p-3 [&>div:last-child]:shadow-soft [&>div:last-child]:backdrop-blur lg:[&>div:last-child]:bottom-4"
    >
      {product && <input type="hidden" name="id" value={product.id} />}
      <input type="hidden" name="imageUrl" value={p.imageUrl ?? ""} />

      <section className="card p-5 sm:p-6">
        <h2 className="mb-4 text-2xl">About this product</h2>
        <div className="grid gap-5 md:grid-cols-[14rem_minmax(0,1fr)]">
          <div>
            <span className="label">Photo</span>
            <label className="photo-tile flex aspect-square cursor-pointer items-center justify-center rounded-2xl border border-line">
              {preview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={preview} alt="" className={`size-full ${fit === "cover" ? "object-cover" : "object-contain"}`} />
              ) : (
                <span className="flex flex-col items-center gap-2 text-sm text-muted">
                  <ImagePlus className="size-8" strokeWidth={1.5} /> Add a photo
                </span>
              )}
              <input
                key={p.imageUrl ?? ""}
                type="file"
                name="photo"
                accept="image/*"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) setPreview(URL.createObjectURL(file));
                }}
              />
            </label>
            <p className="hint">Tap the photo to {preview ? "change it" : "choose one"}. Square photos on a white background look best.</p>
            <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
              {[
                { v: "contain", t: "Fit whole photo" },
                { v: "cover", t: "Fill the tile" },
              ].map(({ v, t }) => (
                <label key={v} className={`flex min-h-11 cursor-pointer items-center justify-center rounded-xl border px-2 text-center font-medium ${fit === v ? "border-burgundy bg-burgundy-soft text-burgundy" : "border-line bg-white"}`}>
                  <input type="radio" name="imageFit" value={v} checked={fit === v} onChange={() => setFit(v)} className="sr-only" />
                  {t}
                </label>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="label" htmlFor="name">Name</label>
              <input id="name" name="name" required maxLength={150} value={name} onChange={(e) => setName(e.target.value)} className="field" />
            </div>
            <div>
              <label className="label" htmlFor="categoryId">Collection</label>
              <select id="categoryId" name="categoryId" defaultValue={p.categoryId ?? categories[0]?.id} className="field">
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="description">What&apos;s in it</label>
              <textarea id="description" name="description" defaultValue={p.description ?? ""} rows={3} className="field" placeholder="e.g. 4 flavored creamed honeys on a serving board." />
            </div>
            <div>
              <label className="label" htmlFor="notes">Small print</label>
              <textarea id="notes" name="notes" defaultValue={p.notes ?? ""} rows={2} className="field" placeholder="Kashrut details, “board may vary”, etc." />
            </div>
            <div className="max-w-xs">
              <label className="label" htmlFor="size">Size (optional)</label>
              <input id="size" name="size" defaultValue={p.size ?? ""} className="field" placeholder="e.g. 120 ml / 4 oz jar" />
            </div>
          </div>
        </div>
      </section>

      <section className="card p-5 sm:p-6">
        <h2 className="mb-1 text-2xl">Price &amp; availability</h2>
        <p className="hint mb-4">Each shop has its own price and its own stock.</p>
        <div className="grid gap-4 md:grid-cols-2">
          <RegionPanel code="IL" title="Israel" symbol="₪" p={p} />
          <RegionPanel code="US" title="USA" symbol="$" p={p} />
        </div>
        <div className="mt-4 max-w-xs">
          <label className="label" htmlFor="lowStockAt">Warn me when stock drops to</label>
          <input id="lowStockAt" name="lowStockAt" type="number" min={0} inputMode="numeric" defaultValue={p.lowStockAt ?? 5} className="field max-w-[8rem]" />
          <p className="hint">Only matters when you count stock.</p>
        </div>
      </section>

      <section className="card p-5 sm:p-6">
        <h2 className="mb-4 text-2xl">Options</h2>
        <div className="grid gap-x-8 gap-y-4 md:grid-cols-2">
          <div>
            <CheckRow name="allFlavors" defaultChecked={allFlavors} onChange={setAllFlavors} label="Includes every flavor" hint="No choosing needed (like the Honeycomb board)." />
            {!allFlavors && (
              <div className="mt-2">
                <label className="label" htmlFor="flavorSlots">How many flavors does the customer choose?</label>
                <select id="flavorSlots" name="flavorSlots" defaultValue={p.flavorSlots ?? 0} className="field max-w-[12rem]">
                  {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                    <option key={n} value={n}>{n === 0 ? "None" : n}</option>
                  ))}
                </select>
              </div>
            )}
          </div>
          <div>
            <label className="label" htmlFor="minQty">Smallest order</label>
            <input id="minQty" name="minQty" type="number" min={1} inputMode="numeric" defaultValue={p.minQty ?? 1} className="field max-w-[8rem]" />
            <p className="hint">Usually 1. Corporate boards use 5.</p>
          </div>
          <CheckRow name="needsDelivery" defaultChecked={p.needsDelivery ?? true} label="Needs delivery or pickup" hint="Switch off for gifts you deliver on the customer's behalf (Sponsor a Board)." />
          <CheckRow name="featured" defaultChecked={Boolean(p.featured)} label="Show on the home page" hint="Appears among the featured products." />
        </div>

        <details className="mt-5 border-t border-line pt-4">
          <summary className="text-sm font-medium text-muted">Advanced</summary>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="sortOrder">Position in the list</label>
              <input id="sortOrder" name="sortOrder" type="number" inputMode="numeric" defaultValue={p.sortOrder ?? 0} className="field max-w-[8rem]" />
              <p className="hint">Lower numbers come first.</p>
            </div>
            <div>
              <label className="label" htmlFor="slug">Web address</label>
              <input id="slug" name="slug" defaultValue={p.slug ?? ""} placeholder={slugify(name) || "made from the name"} className="field" />
              <p className="hint">The last part of the product&apos;s link. Changing it breaks links people have already shared.</p>
            </div>
          </div>
        </details>
      </section>
    </ActionForm>
  );
}
