import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { getStripe } from "@/lib/stripe";
import { markOrderPaid } from "@/lib/orders";

// Same URL as the old site (/api/webhook), so the existing Stripe webhook keeps working.
export async function POST(request: Request) {
  const signature = request.headers.get("stripe-signature");
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!signature || !secret) return new NextResponse("Webhook not configured", { status: 400 });

  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(await request.text(), signature, secret);
  } catch (error) {
    console.error("Stripe webhook signature check failed", error);
    return new NextResponse("Bad signature", { status: 400 });
  }

  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    const session = event.data.object as Stripe.Checkout.Session;
    const orderId = Number(session.metadata?.orderId);
    if (session.payment_status === "paid" && Number.isInteger(orderId) && orderId > 0) {
      // Throwing here makes Stripe retry later, so a paid order is never lost.
      await markOrderPaid(orderId, {
        stripeSessionId: session.id,
        paymentIntent: typeof session.payment_intent === "string" ? session.payment_intent : (session.payment_intent?.id ?? null),
      });
    } else if (!orderId) {
      console.warn("Stripe session without an order id", session.id);
    }
  }
  return NextResponse.json({ received: true });
}
