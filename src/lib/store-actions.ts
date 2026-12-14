"use server";

import { cookies, headers } from "next/headers";
import { z } from "zod";
import { db } from "@/db";
import { messages } from "@/db/schema";
import { REGION_COOKIE, parseRegion, type Region } from "./region";
import { getRegion } from "./region-server";
import { quoteCart, type CartLineInput, type Quote } from "./quote";
import { sendContactEmails } from "./email";

export async function setRegionAction(region: Region) {
  (await cookies()).set(REGION_COOKIE, parseRegion(region), {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });
}

export async function quoteAction(input: {
  lines: CartLineInput[];
  deliveryCode?: string | null;
  promoCode?: string | null;
}): Promise<Quote> {
  const region = await getRegion();
  return quoteCart({ region, ...input });
}

const contactSchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().email().max(200),
  phone: z.string().trim().max(40).default(""),
  body: z.string().trim().min(1).max(4000),
  topic: z.enum(["general", "wholesale", "corporate"]).default("general"),
  website: z.string().optional(), // honeypot — real people never fill this in
});

export type ContactState = { ok: boolean; error?: string } | null;

export async function sendContactAction(_prev: ContactState, form: FormData): Promise<ContactState> {
  const parsed = contactSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, error: "Please fill in your name, a valid email and a message." };
  const { website, ...data } = parsed.data;
  if (website && website.trim() !== "") return { ok: true }; // bot: pretend it worked

  // Light flood protection: at most 5 messages per 10 minutes from one address.
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "";
  const region = await getRegion();
  const recent = await db.query.messages.findMany({
    where: (m, { and, eq, gt }) => and(eq(m.email, data.email), gt(m.createdAt, new Date(Date.now() - 10 * 60_000))),
    limit: 6,
  });
  if (recent.length >= 5) return { ok: false, error: "You've sent a few messages already — we'll be in touch soon!" };
  void ip;

  await db.insert(messages).values({ ...data, region });
  try {
    await sendContactEmails({ ...data, region });
  } catch (error) {
    console.error("Contact email failed (message is saved in the admin)", error);
  }
  return { ok: true };
}
