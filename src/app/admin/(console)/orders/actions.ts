"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { ORDER_STATUSES, orderEvents, orderItems, orders, products, type OrderStatus } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { sendOrderEmails, sendStatusEmail } from "@/lib/email";
import { createOrder, markOrderPaid, type CheckoutDetails } from "@/lib/orders";
import { readyLabel, statusLabel } from "@/lib/order-status";
import { quoteCart, type Quote } from "@/lib/quote";
import { parseRegion, type Region } from "@/lib/region";
import type { ActionState } from "@/lib/admin/format";

async function loadOrder(id: number) {
  const [order] = await db.select().from(orders).where(eq(orders.id, id));
  return order ?? null;
}
async function log(orderId: number, message: string, actor: string) {
  await db.insert(orderEvents).values({ orderId, message, actor });
}
function refresh(id?: number) {
  revalidatePath("/admin", "layout");
  if (id) revalidatePath(`/admin/orders/${id}`);
}

export async function setOrderStatus(id: number, status: OrderStatus, emailCustomer: boolean): Promise<ActionState> {
  const admin = await requireAdmin();
  if (!ORDER_STATUSES.includes(status) || status === "pending" || status === "cancelled") return { ok: false, message: "Unknown step." };
  const order = await loadOrder(id);
  if (!order) return { ok: false, message: "Order not found." };
  if (order.status === status) return { ok: true };

  await db.update(orders).set({ status, updatedAt: new Date() }).where(eq(orders.id, id));
  const label = status === "ready" ? readyLabel(order.isPickup, order.region) : statusLabel[status];
  await log(id, `Marked as “${label}”`, admin.name);

  let message: string | undefined;
  if (emailCustomer && status === "ready" && order.customerEmail) {
    try {
      const headline = order.isPickup ? "Your order is ready for pickup" : order.region === "US" ? "Your order has shipped" : "Your order is on its way";
      const body = order.isPickup
        ? `Your order is packed and waiting for you: ${order.deliveryLabel}.`
        : order.region === "US"
          ? "Your order has been shipped and should arrive within a few business days."
          : "Your order is out for delivery and will arrive shortly.";
      await sendStatusEmail({ ...order, status }, headline, body);
      await log(id, "Customer emailed about the update", admin.name);
      message = "Saved and customer emailed";
    } catch {
      await log(id, "Update email could not be sent", "system");
      message = "Saved, but the email could not be sent";
    }
  }
  refresh(id);
  return { ok: true, message };
}

export async function cancelOrder(id: number, restock: boolean): Promise<ActionState> {
  const admin = await requireAdmin();
  const order = await loadOrder(id);
  if (!order) return { ok: false, message: "Order not found." };
  if (order.status === "cancelled") return { ok: true };

  await db.transaction(async (tx) => {
    // Stock only ever left the shelf for paid orders, so only those can go back.
    if (restock && order.paymentStatus !== "unpaid") {
      const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, id));
      const column = order.region === "US" ? products.stockUS : products.stockIL;
      const key = order.region === "US" ? "stockUS" : "stockIL";
      for (const item of items) {
        if (!item.productId) continue;
        // Products that aren't counted (null) stay uncounted.
        await tx.update(products).set({ [key]: sql`${column} + ${item.quantity}` }).where(eq(products.id, item.productId));
      }
    }
    await tx.update(orders).set({ status: "cancelled", updatedAt: new Date() }).where(eq(orders.id, id));
    await tx.insert(orderEvents).values({
      orderId: id,
      message: restock && order.paymentStatus !== "unpaid" ? "Order cancelled — items put back in stock" : "Order cancelled",
      actor: admin.name,
    });
  });
  refresh(id);
  revalidatePath("/admin/stock");
  return { ok: true };
}

export async function reopenOrder(id: number): Promise<ActionState> {
  const admin = await requireAdmin();
  const order = await loadOrder(id);
  if (!order || order.status !== "cancelled") return { ok: false, message: "This order isn't cancelled." };
  await db
    .update(orders)
    .set({ status: order.paymentStatus === "unpaid" && order.source === "web" ? "pending" : "new", updatedAt: new Date() })
    .where(eq(orders.id, id));
  await log(id, "Order re-opened (stock was not changed)", admin.name);
  refresh(id);
  return { ok: true };
}

export async function markRefunded(id: number): Promise<ActionState> {
  const admin = await requireAdmin();
  const order = await loadOrder(id);
  if (!order) return { ok: false, message: "Order not found." };
  await db.update(orders).set({ paymentStatus: "refunded", updatedAt: new Date() }).where(eq(orders.id, id));
  await log(id, "Recorded as refunded", admin.name);
  refresh(id);
  return { ok: true };
}

export async function markPaidByHand(id: number, sendEmails: boolean): Promise<ActionState> {
  const admin = await requireAdmin();
  const result = await markOrderPaid(id, { note: `Marked as paid by hand (${admin.name})`, sendEmails });
  if (!result) return { ok: false, message: "Order not found." };
  refresh(id);
  revalidatePath("/admin/stock");
  return { ok: true };
}

export async function saveInternalNotes(data: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = Number(data.get("id"));
  const notes = String(data.get("notes") ?? "").slice(0, 5000);
  if (!Number.isInteger(id)) return { ok: false };
  await db.update(orders).set({ internalNotes: notes }).where(eq(orders.id, id));
  revalidatePath(`/admin/orders/${id}`);
  return { ok: true };
}

export async function resendConfirmation(id: number): Promise<ActionState> {
  const admin = await requireAdmin();
  const order = await loadOrder(id);
  if (!order) return { ok: false, message: "Order not found." };
  const items = await db.select().from(orderItems).where(eq(orderItems.orderId, id));
  try {
    await sendOrderEmails(order, items);
  } catch {
    return { ok: false, message: "The email could not be sent." };
  }
  await log(id, "Confirmation email sent again", admin.name);
  refresh(id);
  return { ok: true };
}

export async function deleteOrder(id: number): Promise<ActionState> {
  await requireAdmin();
  const order = await loadOrder(id);
  if (!order) redirect("/admin/orders");
  if (order.source !== "test" && order.status !== "pending") {
    return { ok: false, message: "Real orders can't be deleted — cancel it instead so there's a record." };
  }
  await db.delete(orders).where(eq(orders.id, id));
  refresh();
  redirect("/admin/orders");
}

/* ── Orders entered by hand ─────────────────────────────────────────────── */

const manualSchema = z.object({
  region: z.string(),
  lines: z
    .array(z.object({ productId: z.number().int(), quantity: z.number().int().min(1).max(500), flavors: z.array(z.string().max(80)).max(12) }))
    .min(1, "Add at least one product.")
    .max(60),
  delivery: z.string().max(80), // option code, "custom" or ""
  customLabel: z.string().max(200),
  customFee: z.number().int().min(0).max(10_000_00),
  promoCode: z.string().max(60),
  details: z.object({
    customerName: z.string().trim().min(1, "Please enter the customer's name.").max(200),
    customerEmail: z.union([z.literal(""), z.email("That email address doesn't look right.")]),
    customerPhone: z.string().max(60),
    recipientName: z.string().max(200),
    recipientPhone: z.string().max(60),
    address: z.string().max(300),
    homeType: z.string().max(20),
    apartment: z.string().max(40),
    floor: z.string().max(40),
    entryCode: z.string().max(40),
    city: z.string().max(120),
    state: z.string().max(60),
    zip: z.string().max(20),
    institution: z.string().max(200),
    giftNote: z.string().max(1000),
    comments: z.string().max(1000),
  }),
  internalNotes: z.string().max(5000),
  paid: z.boolean(),
  sendEmails: z.boolean(),
});
export type ManualOrderInput = z.infer<typeof manualSchema>;

async function manualQuote(input: Pick<ManualOrderInput, "region" | "lines" | "delivery" | "customLabel" | "customFee" | "promoCode">): Promise<Quote> {
  const region: Region = parseRegion(input.region);
  const custom = input.delivery === "custom";
  const quote = await quoteCart({
    region,
    lines: input.lines,
    deliveryCode: custom ? null : input.delivery || null,
    promoCode: input.promoCode || null,
  });
  if (custom && quote.needsDelivery) {
    // A delivery price agreed with the customer directly (e.g. over WhatsApp).
    const fee = input.customFee;
    const linesOk = quote.lines.length > 0 && quote.lines.every((l) => !l.problem);
    return {
      ...quote,
      delivery: { code: "custom", label: input.customLabel.trim() || "Delivery (price agreed with customer)", price: fee, isPickup: false, whatsappOnly: false, towns: [], note: "" },
      deliveryFee: fee,
      total: quote.total - quote.deliveryFee + fee,
      ok: linesOk,
    };
  }
  return quote;
}

/** Live price check while the order is being put together. */
export async function previewManualOrder(input: Pick<ManualOrderInput, "region" | "lines" | "delivery" | "customLabel" | "customFee" | "promoCode">): Promise<Quote> {
  await requireAdmin();
  return manualQuote(input);
}

export async function createManualOrder(raw: ManualOrderInput): Promise<ActionState> {
  const admin = await requireAdmin();
  const parsed = manualSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Please check the form." };
  const input = parsed.data;
  const quote = await manualQuote(input);
  if (quote.promoError) return { ok: false, message: quote.promoError };
  if (quote.problems.length) return { ok: false, message: quote.problems[0] };
  if (quote.needsDelivery && !quote.delivery) return { ok: false, message: "Please choose how this order will be delivered or picked up." };
  if (!quote.ok) return { ok: false, message: "Something in this order needs fixing before it can be saved." };

  const details: CheckoutDetails = { ...input.details, customerName: input.details.customerName.trim() };
  const order = await createOrder({ quote, details, source: "manual", internalNotes: input.internalNotes });
  if (input.paid) {
    await markOrderPaid(order.id, { note: `Marked as paid by hand (${admin.name})`, sendEmails: input.sendEmails });
  } else {
    // Not paid yet, but it is a real order Batya has agreed to — show it in the to-do list.
    await db.update(orders).set({ status: "new" }).where(eq(orders.id, order.id));
    await log(order.id, "Saved as not paid yet", admin.name);
  }
  refresh();
  revalidatePath("/admin/stock");
  redirect(`/admin/orders/${order.id}`);
}
