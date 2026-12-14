import "server-only";
import { randomBytes } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { orderEvents, orderItems, orders, products, promoCodes } from "@/db/schema";
import type { Order, OrderItem } from "@/db/schema";
import type { Quote } from "./quote";
import { regionInfo } from "./region";
import { sendOrderEmails } from "./email";

export type CheckoutDetails = {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  recipientName: string;
  recipientPhone: string;
  address: string;
  homeType: string;
  apartment: string;
  floor: string;
  entryCode: string;
  city: string;
  state: string;
  zip: string;
  institution: string;
  giftNote: string;
  comments: string;
};

/** Saves an order from an already-validated quote. It starts unpaid ("pending"). */
export async function createOrder(input: {
  quote: Quote;
  details: CheckoutDetails;
  source?: "web" | "manual" | "test";
  internalNotes?: string;
}): Promise<Order> {
  const { quote, details } = input;
  return db.transaction(async (tx) => {
    const [row] = await tx
      .insert(orders)
      .values({
        number: `tmp-${randomBytes(8).toString("hex")}`,
        token: randomBytes(18).toString("base64url"),
        status: "pending",
        paymentStatus: "unpaid",
        source: input.source ?? "web",
        region: quote.region,
        currency: regionInfo[quote.region].currency,
        subtotal: quote.subtotal,
        discount: quote.discount,
        deliveryFee: quote.deliveryFee,
        total: quote.total,
        promoCode: quote.promo?.code ?? "",
        promoPercent: quote.promo?.percent ?? 0,
        deliveryCode: quote.delivery?.code ?? "",
        deliveryLabel: quote.delivery?.label ?? "",
        isPickup: quote.delivery?.isPickup ?? false,
        internalNotes: input.internalNotes ?? "",
        ...details,
      })
      .returning();
    const number = `TB-${1000 + row.id}`;
    await tx.update(orders).set({ number }).where(eq(orders.id, row.id));
    await tx.insert(orderItems).values(
      quote.lines.map((l) => ({
        orderId: row.id,
        productId: l.productId,
        name: l.name,
        flavors: l.flavors.join(", "),
        imageUrl: l.imageUrl,
        quantity: l.quantity,
        unitPrice: l.unitNet,
        lineTotal: l.lineTotal,
      })),
    );
    await tx.insert(orderEvents).values({
      orderId: row.id,
      message: input.source === "manual" ? "Order entered by hand" : "Checkout started",
      actor: input.source === "manual" ? "admin" : "customer",
    });
    return { ...row, number };
  });
}

/**
 * Marks an order paid, takes the items out of stock and sends the emails.
 * Safe to call twice (Stripe can deliver the same webhook more than once).
 */
export async function markOrderPaid(
  orderId: number,
  payment: { stripeSessionId?: string | null; paymentIntent?: string | null; note?: string; sendEmails?: boolean } = {},
): Promise<{ order: Order; items: OrderItem[]; alreadyPaid: boolean } | null> {
  const result = await db.transaction(async (tx) => {
    const [order] = await tx.select().from(orders).where(eq(orders.id, orderId)).for("update");
    if (!order) return null;
    const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, orderId));
    if (order.paymentStatus === "paid") return { order, items, alreadyPaid: true };

    const stockColumn = order.region === "US" ? products.stockUS : products.stockIL;
    const stockKey = order.region === "US" ? "stockUS" : "stockIL";
    for (const item of items) {
      if (!item.productId) continue;
      // Only products whose stock is being counted (not null) are decremented.
      await tx
        .update(products)
        .set({ [stockKey]: sql`GREATEST(${stockColumn} - ${item.quantity}, 0)` })
        .where(eq(products.id, item.productId));
    }
    if (order.promoCode) {
      await tx
        .update(promoCodes)
        .set({ timesUsed: sql`${promoCodes.timesUsed} + 1` })
        .where(eq(promoCodes.code, order.promoCode));
    }
    const now = new Date();
    const [updated] = await tx
      .update(orders)
      .set({
        status: order.status === "pending" ? "new" : order.status,
        paymentStatus: "paid",
        paidAt: now,
        updatedAt: now,
        stripeSessionId: payment.stripeSessionId ?? order.stripeSessionId,
        stripePaymentIntent: payment.paymentIntent ?? order.stripePaymentIntent,
      })
      .where(eq(orders.id, orderId))
      .returning();
    await tx.insert(orderEvents).values({ orderId, message: payment.note ?? "Payment received" });
    return { order: updated, items, alreadyPaid: false };
  });

  if (result && !result.alreadyPaid && payment.sendEmails !== false) {
    try {
      await sendOrderEmails(result.order, result.items);
    } catch (error) {
      console.error("Order emails failed", error);
      await db.insert(orderEvents).values({ orderId, message: "Confirmation email could not be sent" });
    }
  }
  return result;
}

export async function getOrderByNumberAndToken(number: string, token: string) {
  const [order] = await db.select().from(orders).where(eq(orders.number, number));
  if (!order || order.token !== token) return null;
  const items = await db.select().from(orderItems).where(eq(orderItems.orderId, order.id));
  return { order, items };
}
