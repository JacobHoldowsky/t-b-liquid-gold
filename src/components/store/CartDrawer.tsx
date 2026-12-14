"use client";

import Link from "next/link";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { ShoppingBag, Trash2, X } from "lucide-react";
import { formatMoney } from "@/lib/region";
import { Photo } from "./Photo";
import { Qty } from "./Qty";
import { useStore } from "./StoreProvider";

export function CartDrawer() {
  const { drawerOpen, closeDrawer, items, subtotal, region, setQuantity, remove } = useStore();
  const pathname = usePathname();

  useEffect(() => closeDrawer(), [pathname]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeDrawer();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [drawerOpen, closeDrawer]);

  if (!drawerOpen) return null;
  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Your cart">
      <button type="button" aria-label="Close cart" className="animate-fade absolute inset-0 bg-ink/40" onClick={closeDrawer} />
      <aside className="animate-drawer absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-cream shadow-lift">
        <div className="flex items-center justify-between border-b border-line px-6 py-5">
          <h2 className="text-3xl">Your cart</h2>
          <button type="button" onClick={closeDrawer} aria-label="Close cart" className="grid h-10 w-10 place-items-center rounded-full hover:bg-sand">
            <X size={20} />
          </button>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-8 text-center">
            <span className="grid h-16 w-16 place-items-center rounded-full bg-sand text-honey-deep">
              <ShoppingBag size={26} strokeWidth={1.4} />
            </span>
            <p className="font-display text-2xl">Nothing here yet</p>
            <p className="text-muted">Something sweet is only a click away.</p>
            <Link href="/shop/honey-jars" className="btn btn-primary mt-2" onClick={closeDrawer}>
              Shop the honeys
            </Link>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-line overflow-y-auto px-6">
              {items.map((item) => (
                <li key={item.key} className="flex gap-4 py-5">
                  <Link href={`/product/${item.slug}`} className="shrink-0">
                    <Photo src={item.imageUrl} alt="" fit={item.imageFit} sizes="80px" className="h-24 w-20 rounded-xl" />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <Link href={`/product/${item.slug}`} className="font-display text-xl leading-tight hover:text-burgundy">
                        {item.name}
                      </Link>
                      <button
                        type="button"
                        onClick={() => remove(item.key)}
                        aria-label={`Remove ${item.name}`}
                        className="-mr-2 -mt-1 grid h-9 w-9 shrink-0 place-items-center rounded-full text-muted hover:bg-sand hover:text-burgundy"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                    {item.flavors.length ? <p className="mt-0.5 text-[13px] leading-snug text-muted">{item.flavors.join(", ")}</p> : null}
                    <div className="mt-3 flex items-center justify-between">
                      <Qty small value={item.quantity} min={item.minQty} max={item.maxQty} onChange={(n) => setQuantity(item.key, n)} />
                      <span className="font-medium tabular-nums">{formatMoney(item.price * item.quantity, region)}</span>
                    </div>
                    {item.minQty > 1 ? <p className="mt-1 text-xs text-muted">Minimum order {item.minQty}</p> : null}
                  </div>
                </li>
              ))}
            </ul>
            <div className="border-t border-line bg-paper px-6 pb-6 pt-5">
              <div className="flex items-baseline justify-between">
                <span className="text-muted">Subtotal</span>
                <span className="font-display text-3xl tabular-nums">{formatMoney(subtotal, region)}</span>
              </div>
              <p className="mt-1 text-[13px] text-muted">Delivery is calculated at checkout.</p>
              <Link href="/checkout" className="btn btn-primary btn-lg mt-4 w-full" onClick={closeDrawer}>
                Checkout
              </Link>
              <button type="button" onClick={closeDrawer} className="btn btn-ghost mt-2 w-full">
                Keep shopping
              </button>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
