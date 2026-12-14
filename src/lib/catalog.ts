import type { Product, Category, Flavor, DeliveryOption } from "@/db/schema";
import type { Region } from "./region";

/** Region-resolved view of a product — safe to send to the browser. */
export type ShopProduct = {
  id: number;
  slug: string;
  name: string;
  description: string;
  notes: string;
  size: string;
  imageUrl: string;
  imageFit: "contain" | "cover";
  price: number;
  available: boolean;
  /** Units left when stock is counted and running low, otherwise null. */
  lowStock: number | null;
  /** Most that can be ordered right now (null = no limit). */
  maxQty: number | null;
  flavorSlots: number;
  allFlavors: boolean;
  minQty: number;
  needsDelivery: boolean;
  categorySlug: string;
  categoryName: string;
};

export function priceFor(p: Product, region: Region): number | null {
  return region === "US" ? p.priceUS : p.priceIL;
}
export function stockFor(p: Product, region: Region): number | null {
  return region === "US" ? p.stockUS : p.stockIL;
}
export function isListed(p: Product, region: Region): boolean {
  if (p.archived) return false;
  const active = region === "US" ? p.activeUS : p.activeIL;
  return active && priceFor(p, region) != null;
}
export function isAvailable(p: Product, region: Region): boolean {
  if (!isListed(p, region)) return false;
  const soldOut = region === "US" ? p.soldOutUS : p.soldOutIL;
  if (soldOut) return false;
  const stock = stockFor(p, region);
  return stock == null || stock >= p.minQty;
}

export function toShopProduct(p: Product, c: Category, region: Region): ShopProduct {
  const stock = stockFor(p, region);
  const available = isAvailable(p, region);
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    description: p.description,
    notes: p.notes,
    size: p.size,
    imageUrl: p.imageUrl,
    imageFit: p.imageFit === "cover" ? "cover" : "contain",
    price: priceFor(p, region) ?? 0,
    available,
    lowStock: available && stock != null && stock <= p.lowStockAt ? stock : null,
    maxQty: stock,
    flavorSlots: p.flavorSlots,
    allFlavors: p.allFlavors,
    minQty: p.minQty,
    needsDelivery: p.needsDelivery,
    categorySlug: c.slug,
    categoryName: c.name,
  };
}

export function categoryVisible(c: Category, region: Region): boolean {
  return region === "US" ? c.visibleUS : c.visibleIL;
}
export function flavorActive(f: Flavor, region: Region): boolean {
  return region === "US" ? f.activeUS : f.activeIL;
}

export type ShopDelivery = {
  code: string;
  label: string;
  price: number;
  isPickup: boolean;
  whatsappOnly: boolean;
  towns: string[];
  note: string;
};
export function toShopDelivery(d: DeliveryOption): ShopDelivery {
  return {
    code: d.code,
    label: d.label,
    price: d.price,
    isPickup: d.isPickup,
    whatsappOnly: d.whatsappOnly,
    towns: d.towns
      .split(/[,\n]/)
      .map((t) => t.trim())
      .filter(Boolean),
    note: d.note,
  };
}
