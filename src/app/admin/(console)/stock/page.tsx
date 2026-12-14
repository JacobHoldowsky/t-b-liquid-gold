import Link from "next/link";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { categories, flavors, products } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { isListed } from "@/lib/catalog";
import { parseRegion } from "@/lib/region";
import { PageHeader } from "../../_components/bits";
import { FlavorList, StockList, type StockRow } from "./stock-list";

export const metadata = { title: "Stock" };

export default async function StockPage({ searchParams }: { searchParams: Promise<{ shop?: string }> }) {
  await requireAdmin();
  const region = parseRegion((await searchParams).shop);
  const [rows, flavorRows] = await Promise.all([
    db
      .select({ p: products, c: categories })
      .from(products)
      .innerJoin(categories, eq(products.categoryId, categories.id))
      .where(eq(products.archived, false))
      .orderBy(asc(categories.sortOrder), asc(products.sortOrder), asc(products.name)),
    db.select().from(flavors).orderBy(asc(flavors.sortOrder), asc(flavors.name)),
  ]);
  const us = region === "US";
  const list: StockRow[] = rows
    .filter((r) => isListed(r.p, region))
    .map(({ p, c }) => ({
      id: p.id,
      name: p.name,
      imageUrl: p.imageUrl,
      imageFit: p.imageFit,
      category: c.name + ((us ? c.visibleUS : c.visibleIL) ? "" : " (collection hidden)"),
      soldOut: us ? p.soldOutUS : p.soldOutIL,
      stock: us ? p.stockUS : p.stockIL,
      lowStockAt: p.lowStockAt,
      minQty: p.minQty,
    }));

  return (
    <div>
      <PageHeader
        title="Stock"
        intro="Flip “Sold out” the moment something runs out. If you like, count jars and boards too — the number goes down by itself with every order."
      />

      <div className="mb-5 grid max-w-sm grid-cols-2 gap-1 rounded-full border border-line bg-paper p-1">
        {(["IL", "US"] as const).map((r) => (
          <Link
            key={r}
            href={r === "IL" ? "/admin/stock" : "/admin/stock?shop=US"}
            aria-current={region === r ? "page" : undefined}
            className={`flex min-h-10 items-center justify-center rounded-full text-sm font-medium ${region === r ? "bg-burgundy text-paper" : "text-ink hover:bg-sand"}`}
          >
            {r === "IL" ? "Israel shop" : "USA shop"}
          </Link>
        ))}
      </div>

      <StockList key={region} rows={list} region={region} />

      <section className="mt-12">
        <h2 className="text-3xl">Flavors</h2>
        <p className="mb-4 mt-1 max-w-2xl text-[0.95rem] text-muted">
          The flavors customers can pick when a gift lets them choose. Switch one off when you&apos;ve run out and it disappears from the choices straight away.
        </p>
        <FlavorList flavors={flavorRows.map(({ id, name, activeIL, activeUS }) => ({ id, name, activeIL, activeUS }))} />
      </section>
    </div>
  );
}
