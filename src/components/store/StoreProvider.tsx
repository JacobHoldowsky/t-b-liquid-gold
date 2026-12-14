"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { Region } from "@/lib/region";
import type { ShopProduct } from "@/lib/catalog";

export type CartItem = {
  /** productId + flavors — the same product with different flavors is a separate line. */
  key: string;
  productId: number;
  slug: string;
  name: string;
  imageUrl: string;
  imageFit: string;
  price: number;
  quantity: number;
  flavors: string[];
  minQty: number;
  maxQty: number | null;
};

type Store = {
  region: Region;
  items: CartItem[];
  count: number;
  subtotal: number;
  ready: boolean;
  add: (product: ShopProduct, quantity: number, flavors?: string[]) => void;
  setQuantity: (key: string, quantity: number) => void;
  remove: (key: string) => void;
  clear: () => void;
  /** Replace snapshots with fresh server data (prices, names, limits). */
  sync: (fresh: { productId: number; price: number; name: string; maxQty: number | null }[]) => void;
  drawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
};

const Ctx = createContext<Store | null>(null);
const storageKey = (region: Region) => `tb-cart-v2-${region}`;
export const cartKey = (productId: number, flavors: string[] = []) => `${productId}|${flavors.join(",")}`;

export function StoreProvider({ region, children }: { region: Region; children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Each region keeps its own cart, so switching shops never mixes ₪ and $ items.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey(region));
      setItems(raw ? (JSON.parse(raw) as CartItem[]) : []);
    } catch {
      setItems([]);
    }
    setReady(true);
  }, [region]);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(storageKey(region), JSON.stringify(items));
    } catch {
      /* private mode — cart just won't persist */
    }
  }, [items, ready, region]);

  const add = useCallback((p: ShopProduct, quantity: number, flavors: string[] = []) => {
    const key = cartKey(p.id, flavors);
    setItems((prev) => {
      const cap = (q: number) => (p.maxQty != null ? Math.min(q, p.maxQty) : q);
      const existing = prev.find((i) => i.key === key);
      if (existing) {
        return prev.map((i) => (i.key === key ? { ...i, quantity: cap(i.quantity + quantity), price: p.price } : i));
      }
      return [
        ...prev,
        {
          key,
          productId: p.id,
          slug: p.slug,
          name: p.name,
          imageUrl: p.imageUrl,
          imageFit: p.imageFit,
          price: p.price,
          quantity: cap(Math.max(quantity, p.minQty)),
          flavors,
          minQty: p.minQty,
          maxQty: p.maxQty,
        },
      ];
    });
    setDrawerOpen(true);
  }, []);

  const setQuantity = useCallback((key: string, quantity: number) => {
    setItems((prev) =>
      prev.flatMap((i) => {
        if (i.key !== key) return [i];
        if (quantity < i.minQty) return [];
        return [{ ...i, quantity: i.maxQty != null ? Math.min(quantity, i.maxQty) : quantity }];
      }),
    );
  }, []);
  const remove = useCallback((key: string) => setItems((prev) => prev.filter((i) => i.key !== key)), []);
  const clear = useCallback(() => setItems([]), []);
  const sync = useCallback<Store["sync"]>((fresh) => {
    setItems((prev) => {
      let changed = false;
      const next = prev.map((i) => {
        const f = fresh.find((x) => x.productId === i.productId);
        if (!f || (f.price === i.price && f.name === i.name && f.maxQty === i.maxQty)) return i;
        changed = true;
        return { ...i, price: f.price, name: f.name, maxQty: f.maxQty };
      });
      return changed ? next : prev;
    });
  }, []);

  const value = useMemo<Store>(
    () => ({
      region,
      items,
      ready,
      count: items.reduce((n, i) => n + i.quantity, 0),
      subtotal: items.reduce((n, i) => n + i.price * i.quantity, 0),
      add,
      setQuantity,
      remove,
      clear,
      sync,
      drawerOpen,
      openDrawer: () => setDrawerOpen(true),
      closeDrawer: () => setDrawerOpen(false),
    }),
    [region, items, ready, add, setQuantity, remove, clear, sync, drawerOpen],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const value = useContext(Ctx);
  if (!value) throw new Error("useStore must be used inside StoreProvider");
  return value;
}
