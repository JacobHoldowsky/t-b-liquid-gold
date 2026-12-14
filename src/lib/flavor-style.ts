/** A colour and a line of tasting notes for each flavor — used for swatches around the shop. */
export const flavorStyle: Record<string, { color: string; note: string }> = {
  Chocolate: { color: "#5b3524", note: "Rich cocoa, like a truffle you can spread" },
  Cinnamon: { color: "#a9652f", note: "Warm spice — made for challah" },
  Pumpkin: { color: "#c98a3b", note: "Cozy autumn spice" },
  "Sea Salt": { color: "#e3cfa0", note: "Sweet meets salty" },
  Vanilla: { color: "#efe2bf", note: "Soft, creamy and classic" },
  Bourbon: { color: "#b9812f", note: "Deep, oaky warmth" },
  Strawberry: { color: "#d2594e", note: "Bright berry sweetness" },
  Blueberry: { color: "#6b4a78", note: "Jammy and a little tart" },
};

export function flavorOf(productName: string): { name: string; color: string; note: string } | null {
  const name = Object.keys(flavorStyle).find((f) => productName.toLowerCase().startsWith(f.toLowerCase()));
  return name ? { name, ...flavorStyle[name] } : null;
}
