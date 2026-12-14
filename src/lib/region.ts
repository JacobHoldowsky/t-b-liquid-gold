export type Region = "IL" | "US";
export type Currency = "ILS" | "USD";

export const REGIONS: Region[] = ["IL", "US"];
export const REGION_COOKIE = "tb_region";

export const regionInfo: Record<
  Region,
  { name: string; short: string; currency: Currency; symbol: string; whatsapp: string; phone: string }
> = {
  IL: {
    name: "Israel",
    short: "Israel",
    currency: "ILS",
    symbol: "₪",
    whatsapp: "https://wa.me/972534309254",
    phone: "053-430-9254",
  },
  US: {
    name: "United States",
    short: "USA",
    currency: "USD",
    symbol: "$",
    whatsapp: "https://wa.me/message/AUHFRK2KKV27O1",
    phone: "845-269-8649",
  },
};

export function parseRegion(value: unknown): Region {
  return value === "US" ? "US" : "IL";
}

/** Format minor units (agorot / cents) for display: ₪45, $15.50 */
export function formatMoney(minor: number | null | undefined, region: Region): string {
  if (minor == null) return "";
  const { symbol } = regionInfo[region];
  const value = minor / 100;
  const text = Number.isInteger(value)
    ? value.toLocaleString("en-US")
    : value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `${symbol}${text}`;
}

export function currencyRegion(currency: string): Region {
  return currency === "USD" ? "US" : "IL";
}
