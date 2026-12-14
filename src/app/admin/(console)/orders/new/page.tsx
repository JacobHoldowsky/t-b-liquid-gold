import Link from "next/link";
import { asc, eq } from "drizzle-orm";
import { ArrowLeft } from "lucide-react";
import { db } from "@/db";
import { categories, deliveryOptions, flavors, products } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { categoryVisible, flavorActive, isListed, toShopProduct } from "@/lib/catalog";
import type { Region } from "@/lib/region";
import { PageHeader } from "../../../_components/bits";
import { ManualOrderForm, type ManualCatalog } from "./form";

export const metadata = { title: "Add an order" };

export default async function NewOrderPage() {
  await requireAdmin();
  const [rows, flavorRows, deliveryRows] = await Promise.all([
    db
      .select({ p: products, c: categories })
      .from(products)
      .innerJoin(categories, eq(products.categoryId, categories.id))
      .where(eq(products.archived, false))
      .orderBy(asc(categories.sortOrder), asc(products.sortOrder), asc(products.name)),
    db.select().from(flavors).orderBy(asc(flavors.sortOrder), asc(flavors.name)),
    db.select().from(deliveryOptions).where(eq(deliveryOptions.active, true)).orderBy(asc(deliveryOptions.sortOrder), asc(deliveryOptions.id)),
  ]);

  const build = (region: Region): ManualCatalog => ({
    products: rows
      .filter((r) => isListed(r.p, region) && categoryVisible(r.c, region))
      .map((r) => {
        const s = toShopProduct(r.p, r.c, region);
        return {
          id: s.id, name: s.name, price: s.price, available: s.available, flavorSlots: s.flavorSlots, allFlavors: s.allFlavors,
          minQty: s.minQty, category: s.categoryName, imageUrl: s.imageUrl, imageFit: s.imageFit, left: s.maxQty,
        };
      }),
    flavors: flavorRows.filter((f) => flavorActive(f, region)).map((f) => f.name),
    delivery: deliveryRows
      .filter((d) => d.region === region && !d.whatsappOnly)
      .map((d) => ({ code: d.code, label: d.label, price: d.price, isPickup: d.isPickup })),
  });

  return (
    <div>
      <Link href="/admin/orders" className="mb-4 inline-flex min-h-10 items-center gap-1.5 text-sm text-muted hover:text-burgundy">
        <ArrowLeft className="size-4" /> All orders
      </Link>
      <PageHeader
        title="Add an order by hand"
        intro="For orders that come in by WhatsApp or phone. Prices come straight from your product list, and counted stock is updated for you."
      />
      <ManualOrderForm catalog={{ IL: build("IL"), US: build("US") }} />
    </div>
  );
}
