import "server-only";
import Stripe from "stripe";

let client: Stripe | null = null;

export function stripeConfigured() {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}

export function getStripe(): Stripe {
  if (!process.env.STRIPE_SECRET_KEY) throw new Error("Stripe is not configured");
  client ??= new Stripe(process.env.STRIPE_SECRET_KEY);
  return client;
}

/**
 * Without Stripe keys checkout can run in a clearly-labelled practice mode:
 * always in local development, and on a deployed demo only when
 * DEMO_PRACTICE_CHECKOUT=1 is set on that deployment. The live site has Stripe
 * keys and never sets the flag, so this can never happen there.
 */
export function practiceCheckoutAllowed() {
  if (stripeConfigured()) return false;
  return process.env.NODE_ENV !== "production" || process.env.DEMO_PRACTICE_CHECKOUT === "1";
}
