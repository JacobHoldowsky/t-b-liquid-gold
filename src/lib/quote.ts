import "server-only";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { categories, deliveryOptions, flavors, products, promoCodes } from "@/db/schema";
import type { Product } from "@/db/schema";
import type { Region } from "./region";
import {
  categoryVisible,
  flavorActive,
  isAvailable,
  isListed,
  priceFor,
  stockFor,
  toShopDelivery,
  type ShopDelivery,
} from "./catalog";

export type CartLineInput = { productId: number; quantity: number; flavors?: string[] };

export type QuotedLine = {
  productId: number;
  slug: string;
  name: string;
  imageUrl: string;
  imageFit: string;
  flavors: string[];
  quantity: number;
  minQty: number;
  maxQty: number | null;
  /** List price per unit. */
  unitPrice: number;
  /** Price per unit after any promo. */
  unitNet: number;
  lineTotal: number;
  /** Something the customer must fix before paying (sold out, too many…). */
  problem: string | null;
};

export type Quote = {
  region: Region;
  lines: QuotedLine[];
  itemCount: number;
  subtotal: number;
  discount: number;
  promo: { code: string; percent: number; description: string } | null;
  promoError: string | null;
  needsDelivery: boolean;
  delivery: ShopDelivery | null;
  deliveryFee: number;
  total: number;
  /** True when every line is fine and (if needed) a payable delivery option is chosen. */
  ok: boolean;
  problems: string[];
};

/**
 * The one place prices are calculated. The browser only ever sends product IDs,
 * quantities, flavors, a delivery code and a promo code — never a price.
 */
export async function quoteCart(input: {
  region: Region;
  lines: CartLineInput[];
  deliveryCode?: string | null;
  promoCode?: string | null;
}): Promise<Quote> {
  const { region } = input;
  const problems: string[] = [];

  const wanted = input.lines
    .map((l) => ({
      productId: Number(l.productId),
      quantity: Math.floor(Number(l.quantity)),
      flavors: Array.isArray(l.flavors) ? l.flavors.map((f) => String(f).slice(0, 80)) : [],
    }))
    .filter((l) => Number.isInteger(l.productId) && l.quantity > 0)
    .slice(0, 60);

  const ids = [...new Set(wanted.map((l) => l.productId))];
  const rows = ids.length
    ? await db
        .select({ p: products, c: categories })
        .from(products)
        .innerJoin(categories, eq(products.categoryId, categories.id))
        .where(inArray(products.id, ids))
    : [];
  const byId = new Map(rows.map((r) => [r.p.id, r]));
  const allFlavors = await db.select().from(flavors).orderBy(flavors.sortOrder);
  const activeFlavorNames = allFlavors.filter((f) => flavorActive(f, region)).map((f) => f.name);

  // Promo
  let promo: Quote["promo"] = null;
  let promoError: string | null = null;
  const code = (input.promoCode ?? "").trim();
  if (code) {
    const all = await db.select().from(promoCodes).where(eq(promoCodes.active, true));
    const match = all.find((p) => p.code.toLowerCase() === code.toLowerCase());
    if (!match || (match.expiresAt && match.expiresAt < new Date()) || match.percent <= 0 || match.percent > 100) {
      promoError = "That promo code isn't valid right now.";
    } else {
      promo = { code: match.code, percent: match.percent, description: match.description };
    }
  }

  const usedPerProduct = new Map<number, number>();
  const lines: QuotedLine[] = [];
  for (const l of wanted) {
    const row = byId.get(l.productId);
    if (!row) continue; // product was deleted — silently drop
    const p: Product = row.p;
    const unitPrice = priceFor(p, region) ?? 0;
    const unitNet = promo ? unitPrice - Math.round((unitPrice * promo.percent) / 100) : unitPrice;
    const stock = stockFor(p, region);
    const already = usedPerProduct.get(p.id) ?? 0;
    usedPerProduct.set(p.id, already + l.quantity);

    let problem: string | null = null;
    let lineFlavors = l.flavors;
    if (!isListed(p, region) || !categoryVisible(row.c, region)) {
      problem = "No longer available";
    } else if (!isAvailable(p, region)) {
      problem = "Sold out";
    } else if (l.quantity < p.minQty) {
      problem = `Minimum order is ${p.minQty}`;
    } else if (stock != null && already + l.quantity > stock) {
      problem = stock - already > 0 ? `Only ${stock - already} left` : "Sold out";
    } else if (l.quantity > 500) {
      problem = "Please contact us for an order this size";
    }
    if (p.allFlavors) {
      lineFlavors = ["All flavors"];
    } else if (p.flavorSlots > 0) {
      if (lineFlavors.length !== p.flavorSlots) {
        problem ??= `Please choose ${p.flavorSlots} flavors`;
      } else if (lineFlavors.some((f) => !activeFlavorNames.includes(f))) {
        problem ??= "One of the chosen flavors is no longer available";
      }
    } else {
      lineFlavors = [];
    }

    lines.push({
      productId: p.id,
      slug: p.slug,
      name: p.name,
      imageUrl: p.imageUrl,
      imageFit: p.imageFit,
      flavors: lineFlavors,
      quantity: l.quantity,
      minQty: p.minQty,
      maxQty: stock,
      unitPrice,
      unitNet,
      lineTotal: unitNet * l.quantity,
      problem,
    });
    if (problem) problems.push(`${p.name}: ${problem}`);
  }

  const subtotal = lines.reduce((s, l) => s + l.unitPrice * l.quantity, 0);
  const net = lines.reduce((s, l) => s + l.lineTotal, 0);
  const discount = subtotal - net;
  const needsDelivery = lines.some((l) => byId.get(l.productId)!.p.needsDelivery);

  let delivery: ShopDelivery | null = null;
  let deliveryFee = 0;
  if (needsDelivery && input.deliveryCode) {
    const [d] = await db
      .select()
      .from(deliveryOptions)
      .where(
        and(
          eq(deliveryOptions.code, input.deliveryCode),
          eq(deliveryOptions.region, region),
          eq(deliveryOptions.active, true),
        ),
      );
    if (!d) problems.push("That delivery option is no longer available.");
    else if (d.whatsappOnly) problems.push("Please contact us on WhatsApp to arrange delivery to this location.");
    else {
      delivery = toShopDelivery(d);
      deliveryFee = d.price;
    }
  }
  if (!lines.length) problems.push("Your cart is empty.");

  return {
    region,
    lines,
    itemCount: lines.reduce((s, l) => s + l.quantity, 0),
    subtotal,
    discount,
    promo,
    promoError,
    needsDelivery,
    delivery,
    deliveryFee,
    total: net + deliveryFee,
    ok: problems.length === 0 && lines.length > 0 && (!needsDelivery || delivery != null),
    problems,
  };
}
