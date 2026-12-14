import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { promoCodes } from "@/db/schema";
import { getRegion } from "@/lib/region-server";
import { getDeliveryChoices } from "@/lib/queries";
import { getSettings } from "@/lib/settings";
import { practiceCheckoutAllowed } from "@/lib/stripe";
import { CheckoutForm } from "@/components/store/CheckoutForm";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default async function CheckoutPage({ searchParams }: { searchParams: Promise<{ canceled?: string }> }) {
  const region = await getRegion();
  const [{ canceled }, deliveries, settings, promos] = await Promise.all([
    searchParams,
    getDeliveryChoices(region),
    getSettings(),
    db.select({ id: promoCodes.id }).from(promoCodes).where(eq(promoCodes.active, true)).limit(1),
  ]);
  return (
    <div className="container-page pt-10 md:pt-14">
      <h1 className="text-5xl md:text-6xl">Checkout</h1>
      <CheckoutForm
        key={region}
        deliveries={deliveries}
        checkoutEnabled={settings.checkoutEnabled}
        closedMessage={settings.checkoutClosedMessage}
        note={region === "US" ? settings.checkoutNoteUS : settings.checkoutNoteIL}
        hasPromos={promos.length > 0}
        practiceMode={practiceCheckoutAllowed()}
        canceled={canceled === "1"}
      />
    </div>
  );
}
