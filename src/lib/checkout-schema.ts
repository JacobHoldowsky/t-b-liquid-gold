import { z } from "zod";
import type { Region } from "./region";

const text = (max: number) => z.string().trim().max(max).default("");

export const detailsSchema = z.object({
  customerName: z.string().trim().min(2, "Please enter your full name").max(120),
  customerEmail: z.string().trim().email("Please enter a valid email").max(200),
  customerPhone: z.string().trim().min(6, "Please enter your phone number").max(40),
  recipientName: text(120),
  recipientPhone: text(40),
  address: text(200),
  homeType: z.enum(["", "building", "home"]).default(""),
  apartment: text(20),
  floor: text(20),
  entryCode: text(40),
  city: text(80),
  state: text(40),
  zip: text(20),
  institution: text(120),
  giftNote: text(400),
  comments: text(400),
});
export type Details = z.infer<typeof detailsSchema>;

/** Which fields are needed depends on pickup vs delivery and on the country. Returns field → message. */
export function missingDeliveryFields(
  d: Details,
  ctx: { region: Region; needsAddress: boolean; isInstitution: boolean },
): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!ctx.needsAddress) return errors;
  const need = (key: keyof Details, message: string) => {
    if (!String(d[key] ?? "").trim()) errors[key] = message;
  };
  need("recipientName", "Who is this going to?");
  need("address", "Please enter the street and number");
  need("city", "Please enter the city");
  need("recipientPhone", "A local phone number for the recipient");
  if (ctx.region === "US") {
    need("state", "Please enter the state");
    need("zip", "Please enter the zip code");
  } else if (ctx.isInstitution) {
    need("institution", "Please enter the name of the seminary / yeshiva");
  } else {
    need("homeType", "Building or private home?");
    if (d.homeType === "building") need("apartment", "Please enter the apartment number");
  }
  return errors;
}
