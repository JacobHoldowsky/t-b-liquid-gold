const TZ = "Asia/Jerusalem";

export function formatDateTime(d: Date | string | null | undefined): string {
  if (!d) return "";
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ, day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false,
  }).format(new Date(d));
}
export function formatDate(d: Date | string | null | undefined): string {
  if (!d) return "";
  return new Intl.DateTimeFormat("en-GB", { timeZone: TZ, day: "numeric", month: "short", year: "numeric" }).format(new Date(d));
}
/** "5 min ago", "3 hours ago", "yesterday", else a date. */
export function timeAgo(d: Date | string): string {
  const ms = Date.now() - new Date(d).getTime();
  const min = Math.round(ms / 60000);
  if (min < 1) return "just now";
  if (min < 60) return `${min} min ago`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} hour${h === 1 ? "" : "s"} ago`;
  const days = Math.round(h / 24);
  if (days === 1) return "yesterday";
  if (days < 7) return `${days} days ago`;
  return formatDate(d);
}

/** "45" / "15.50" / "₪1,200" -> minor units. Empty -> null. Invalid -> NaN. */
export function parseMoney(input: unknown): number | null {
  const text = String(input ?? "").replace(/[₪$,\s]/g, "");
  if (!text) return null;
  if (!/^\d+(\.\d{1,2})?$/.test(text)) return NaN;
  return Math.round(Number(text) * 100);
}
/** Minor units -> plain editable text ("45", "15.50"). */
export function moneyInput(minor: number | null | undefined): string {
  if (minor == null) return "";
  const v = minor / 100;
  return Number.isInteger(v) ? String(v) : v.toFixed(2);
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/&/g, " and ")
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70);
}

/** Digits for wa.me links. Israeli local numbers (05x…) become 9725x…; 10-digit US numbers get a 1. */
export function whatsappLink(phone: string, region: string): string | null {
  let digits = phone.replace(/\D/g, "");
  if (digits.length < 7) return null;
  if (digits.startsWith("00")) digits = digits.slice(2);
  else if (region === "IL" && digits.startsWith("0")) digits = "972" + digits.slice(1);
  else if (region === "US" && digits.length === 10) digits = "1" + digits;
  return `https://wa.me/${digits}`;
}

export type ActionState = { ok: boolean; message?: string } | null;
