import "server-only";
import { db } from "@/db";
import { settings } from "@/db/schema";

export type SiteSettings = {
  /** Master switch for online payment (replaces commenting out the pay button). */
  checkoutEnabled: boolean;
  checkoutClosedMessage: string;
  /** Thin bar at the very top of every page. */
  announcementEnabled: boolean;
  announcement: string;
  /** Where new-order and contact emails go. Comma separated. */
  notifyEmailsIL: string;
  notifyEmailsUS: string;
  /** Notes printed near the pay button. */
  checkoutNoteIL: string;
  checkoutNoteUS: string;
};

export const defaultSettings: SiteSettings = {
  checkoutEnabled: true,
  checkoutClosedMessage:
    "Online ordering is paused for the moment. Please message us on WhatsApp and we'll gladly take your order.",
  announcementEnabled: false,
  announcement: "",
  notifyEmailsIL: "",
  notifyEmailsUS: "",
  checkoutNoteIL: "If the recipient is not home, the package will be left by the door.",
  checkoutNoteUS:
    "Shipping takes 5–7 business days. Delivery in the Five Towns takes 1–2 business days. If the recipient is not home, the package will be left by the door.",
};

export async function getSettings(): Promise<SiteSettings> {
  const rows = await db.select().from(settings);
  const stored = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  return { ...defaultSettings, ...stored } as SiteSettings;
}

export async function saveSettings(patch: Partial<SiteSettings>) {
  for (const [key, value] of Object.entries(patch)) {
    if (!(key in defaultSettings)) continue;
    await db
      .insert(settings)
      .values({ key, value })
      .onConflictDoUpdate({ target: settings.key, set: { value } });
  }
}
