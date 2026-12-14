import Image from "next/image";
import { Plus } from "lucide-react";
import type { ShopProduct } from "@/lib/catalog";
import type { Region } from "@/lib/region";

/** Fold-out details under the buy button. Everything here is true of every product; product-specific notes come from the admin. */
export function ProductDetails({ product, region }: { product: ShopProduct; region: Region }) {
  const isJar = product.categorySlug === "honey-jars";
  const items: { q: string; a: React.ReactNode }[] = [];
  if (product.notes) items.push({ q: "Good to know", a: <p>{product.notes}</p> });
  items.push({
    q: "Kashrut & allergens",
    a: (
      <div className="flex items-start gap-4">
        <Image src="/images/hechsher.png" alt="Vaad Hakashrus Rabbi Shmuel Weiner" width={60} height={60} className="shrink-0 rounded-lg bg-white p-1" />
        <div className="space-y-2">
          <p>
            Our honey jars are under the strict supervision of Rabbi Shmuel Weiner (Vaad Hakashrus).
            {isJar ? "" : " Other food items in gift packages are under various hashgachos — see the description above."}
          </p>
          {region === "US" && !isJar ? (
            <p>Gift packages on the US shop are not included under this hashgacha — please check the items listed before ordering.</p>
          ) : null}
          <p>All honey flavors are dairy-free, gluten-free and nut-free, and are made in the same facility as nuts, dairy and gluten.</p>
        </div>
      </div>
    ),
  });
  items.push({ q: "Storage", a: <p>Store in a cool or room-temperature place for up to one year. Refrigeration is not needed.</p> });
  if (product.needsDelivery) {
    items.push({
      q: "Delivery",
      a: (
        <p>
          {region === "US"
            ? "Shipped to your door anywhere in the United States."
            : "Delivered anywhere in Israel, or pick up in Ramat Eshkol, Jerusalem."}{" "}
          Rates depend on location and are shown at checkout before you pay.
        </p>
      ),
    });
  }
  return (
    <div className="mt-10 divide-y divide-line border-y border-line">
      {items.map((item, i) => (
        <details key={item.q} className="group" open={i === 0 && !!product.notes}>
          <summary className="flex list-none items-center justify-between gap-4 py-4 text-[13px] font-medium uppercase tracking-[0.18em] [&::-webkit-details-marker]:hidden">
            {item.q}
            <Plus size={18} className="shrink-0 text-honey-deep transition-transform duration-300 group-open:rotate-45" />
          </summary>
          <div className="pb-5 pr-6 text-[15px] leading-relaxed text-muted">{item.a}</div>
        </details>
      ))}
    </div>
  );
}
