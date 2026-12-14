import type { Region } from "./region";

/** "120 ml / 4 oz jar" → metric for Israel, ounces for the USA. */
export function sizeFor(size: string, region: Region): string {
  if (!size.includes("/")) return size;
  const [metric, imperial] = size.split("/").map((s) => s.trim());
  return region === "US" ? imperial : metric;
}
