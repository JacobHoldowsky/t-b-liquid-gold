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
 * Without Stripe keys (local development / previews) checkout can run in a
 * clearly-labelled practice mode. This can never happen on the live site.
 */
export function practiceCheckoutAllowed() {
  return !stripeConfigured() && process.env.NODE_ENV !== "production";
}
