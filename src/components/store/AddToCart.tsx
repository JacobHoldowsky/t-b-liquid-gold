"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ShoppingBag } from "lucide-react";
import type { ShopProduct } from "@/lib/catalog";
import { formatMoney, regionInfo } from "@/lib/region";
import { Qty } from "./Qty";
import { useStore } from "./StoreProvider";

export function AddToCart({ product, flavors }: { product: ShopProduct; flavors: string[] }) {
  const { region, add } = useStore();
  const [quantity, setQuantity] = useState(product.minQty);
  const choosing = product.flavorSlots > 0 && !product.allFlavors;
  const [picked, setPicked] = useState<string[]>(() =>
    choosing ? Array.from({ length: product.flavorSlots }, (_, i) => flavors[i % Math.max(flavors.length, 1)] ?? "") : [],
  );
  const [added, setAdded] = useState(false);
  const mainButton = useRef<HTMLButtonElement>(null);
  const [showBar, setShowBar] = useState(false);

  // On phones, keep a buy bar pinned to the bottom once the main button scrolls away.
  useEffect(() => {
    const el = mainButton.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setShowBar(!entry.isIntersecting && entry.boundingClientRect.top < 200), {
      rootMargin: "-130px 0px 0px 0px", // the sticky header covers the top of the screen
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  if (!product.available) {
    return (
      <div className="mt-8 rounded-2xl border border-line bg-paper p-6">
        <p className="font-display text-2xl">Sold out for now</p>
        <p className="mt-1 text-muted">
          We make everything in small batches.{" "}
          <a href={regionInfo[region].whatsapp} target="_blank" rel="noopener noreferrer" className="text-burgundy underline underline-offset-4">
            Message us on WhatsApp
          </a>{" "}
          and we'll let you know when it's back.
        </p>
      </div>
    );
  }

  function submit() {
    add(product, quantity, product.allFlavors ? ["All flavors"] : choosing ? picked : []);
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  }

  return (
    <div className="mt-8">
      {choosing ? (
        <fieldset>
          <legend className="font-display text-2xl">Choose your {product.flavorSlots} flavors</legend>
          <p className="mt-1 text-sm text-muted">Mix and match — you can pick the same flavor more than once.</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {picked.map((value, i) => (
              <label key={i} className="block">
                <span className="mb-1 block text-xs uppercase tracking-[0.16em] text-muted">Honey {i + 1}</span>
                <select
                  className="field"
                  value={value}
                  onChange={(e) => setPicked((prev) => prev.map((p, j) => (j === i ? e.target.value : p)))}
                >
                  {flavors.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
        </fieldset>
      ) : null}
      {product.allFlavors ? (
        <p className="rounded-xl bg-sand px-4 py-3 text-sm text-ink/80">Includes every flavor: {flavors.join(", ")}.</p>
      ) : null}

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Qty value={quantity} min={product.minQty} max={product.maxQty} onChange={setQuantity} />
        <button ref={mainButton} type="button" onClick={submit} className="btn btn-primary btn-lg min-w-56 flex-1 sm:flex-none">
          {added ? (
            <>
              <Check size={18} /> Added to cart
            </>
          ) : (
            <>
              <ShoppingBag size={18} /> Add to cart · {formatMoney(product.price * quantity, region)}
            </>
          )}
        </button>
      </div>
      {product.minQty > 1 ? <p className="mt-3 text-sm text-muted">Minimum order is {product.minQty}.</p> : null}
      {product.lowStock != null ? <p className="mt-3 text-sm font-medium text-honey-deep">Only {product.lowStock} left</p> : null}

      <div
        className={`no-print fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 shadow-[0_-8px_24px_-12px_rgb(42_26_20/0.25)] backdrop-blur transition duration-300 md:hidden ${
          showBar ? "translate-y-0" : "pointer-events-none translate-y-full"
        }`}
        aria-hidden={!showBar}
      >
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-xl leading-tight">{product.name}</p>
            <p className="text-sm text-muted">{formatMoney(product.price * quantity, region)}</p>
          </div>
          <button type="button" tabIndex={showBar ? 0 : -1} onClick={submit} className="btn btn-primary shrink-0">
            {added ? (
              <>
                <Check size={16} /> Added
              </>
            ) : (
              <>
                <ShoppingBag size={16} /> Add to cart
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
