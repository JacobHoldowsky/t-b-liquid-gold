import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { getRegion } from "@/lib/region-server";
import { regionInfo } from "@/lib/region";
import { getSettings } from "@/lib/settings";
import { quoteCart } from "@/lib/quote";
import { createOrder, markOrderPaid } from "@/lib/orders";
import { detailsSchema, missingDeliveryFields } from "@/lib/checkout-schema";
import { getStripe, practiceCheckoutAllowed, stripeConfigured } from "@/lib/stripe";

const bodySchema = z.object({
  lines: z
    .array(z.object({ productId: z.number().int(), quantity: z.number().int().min(1).max(500), flavors: z.array(z.string().max(80)).max(12).optional() }))
    .min(1)
    .max(60),
  deliveryCode: z.string().max(80).nullable().optional(),
  promoCode: z.string().max(60).nullable().optional(),
  isInstitution: z.boolean().optional(),
  details: detailsSchema,
});

const fail = (error: string, status = 400, fields?: Record<string, string>) => NextResponse.json({ error, fields }, { status });

export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    const fields = Object.fromEntries(parsed.error.issues.filter((i) => i.path[0] === "details").map((i) => [String(i.path[1]), i.message]));
    return fail("Please check the highlighted fields.", 400, fields);
  }
  const { lines, deliveryCode, promoCode, isInstitution, details } = parsed.data;

  const settings = await getSettings();
  if (!settings.checkoutEnabled) return fail(settings.checkoutClosedMessage, 503);

  const region = await getRegion();
  // Prices, stock, delivery and promo are all re-read from the database here.
  const quote = await quoteCart({ region, lines, deliveryCode, promoCode });
  if (quote.promoError) return fail(quote.promoError);
  if (quote.problems.length) return fail(quote.problems[0]);
  if (quote.needsDelivery && !quote.delivery) return fail("Please choose a delivery option.");
  if (!quote.ok) return fail("Something in your cart changed. Please review it and try again.");

  const needsAddress = quote.needsDelivery && !quote.delivery!.isPickup;
  const fieldErrors = missingDeliveryFields(details, { region, needsAddress, isInstitution: Boolean(isInstitution) });
  if (Object.keys(fieldErrors).length) return fail("Please fill in the delivery details.", 400, fieldErrors);

  // Don't keep address fields that don't apply.
  const clean = needsAddress
    ? { ...details, institution: isInstitution ? details.institution : "", homeType: isInstitution || region === "US" ? "" : details.homeType }
    : { ...details, recipientName: "", recipientPhone: "", address: "", homeType: "" as const, apartment: "", floor: "", entryCode: "", city: "", state: "", zip: "", institution: "" };

  const practice = !stripeConfigured();
  if (practice && !practiceCheckoutAllowed()) return fail("Online payment isn't available right now. Please contact us on WhatsApp.", 503);

  const order = await createOrder({ quote, details: clean, source: practice ? "test" : "web" });
  const origin = request.headers.get("origin") || process.env.SITE_URL || new URL(request.url).origin;
  const successUrl = `${origin}/checkout/success?order=${encodeURIComponent(order.number)}&key=${order.token}`;

  if (practice) {
    await markOrderPaid(order.id, { note: "Practice payment (no real charge)" });
    return NextResponse.json({ url: successUrl });
  }

  try {
    const currency = regionInfo[region].currency.toLowerCase();
    const session = await getStripe().checkout.sessions.create({
      mode: "payment",
      customer_email: clean.customerEmail,
      client_reference_id: order.number,
      line_items: [
        ...quote.lines.map((l) => ({
          quantity: l.quantity,
          price_data: {
            currency,
            unit_amount: l.unitNet,
            product_data: { name: l.flavors.length ? `${l.name} (${l.flavors.join(", ")})`.slice(0, 250) : l.name },
          },
        })),
        ...(quote.delivery && quote.deliveryFee > 0
          ? [{ quantity: 1, price_data: { currency, unit_amount: quote.deliveryFee, product_data: { name: `Delivery — ${quote.delivery.label}`.slice(0, 250) } } }]
          : []),
      ],
      metadata: { orderId: String(order.id), orderNumber: order.number },
      payment_intent_data: { metadata: { orderId: String(order.id), orderNumber: order.number }, description: `T&B Liquid Gold order ${order.number}` },
      success_url: successUrl,
      cancel_url: `${origin}/checkout?canceled=1`,
    });
    await db.update(orders).set({ stripeSessionId: session.id }).where(eq(orders.id, order.id));
    return NextResponse.json({ url: session.url });
  } catch (error) {
    console.error("Stripe session failed", error);
    return fail("We couldn't start the payment. Please try again in a moment.", 502);
  }
}
