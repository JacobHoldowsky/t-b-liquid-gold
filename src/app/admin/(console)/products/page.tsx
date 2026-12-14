import Link from "next/link";
import { asc } from "drizzle-orm";
import { Plus, Search } from "lucide-react";
import { db } from "@/db";
import { categories, products, type Product } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { formatMoney, type Region } from "@/lib/region";
import { Empty, PageHeader, Thumb } from "../../_components/bits";

export const metadata = { title: "Products" };

function RegionChip({ p, region }: { p: Product; region: Region }) {
  const us = region === "US";
  const name = us ? "USA" : "Israel";
  const price = us ? p.priceUS : p.priceIL;
  const active = (us ? p.activeUS : p.activeIL) && price != null;
  const stock = us ? p.stockUS : p.stockIL;
  if (!active) return <span className="badge opacity-70">{name}: hidden</span>;
  if ((us ? p.soldOutUS : p.soldOutIL) || (stock != null && stock < p.minQty)) return <span className="badge badge-red">{name}: sold out</span>;
  if (stock != null) return <span className={`badge ${stock <= p.lowStockAt ? "badge-gold" : "badge-green"}`}>{name}: {stock} left</span>;
  return <span className="badge badge-green">{name}: listed</span>;
}

export default async function ProductsPage({ searchParams }: { searchParams: Promise<{ q?: string; archived?: string }> }) {
  await requireAdmin();
  const { q = "", archived } = await searchParams;
  const showArchived = archived === "1";
  const [cats, all] = await Promise.all([
    db.select().from(categories).orderBy(asc(categories.sortOrder)),
    db.select().from(products).orderBy(asc(products.sortOrder), asc(products.name)),
  ]);
  const needle = q.trim().toLowerCase();
  const archivedCount = all.filter((p) => p.archived).length;
  const list = all.filter((p) => p.archived === showArchived && (!needle || p.name.toLowerCase().includes(needle)));

  return (
    <div>
      <PageHeader
        title="Products"
        intro="Everything you sell. Tap a product to change its photo, price or description."
        actions={
          <Link href="/admin/products/new" className="btn btn-primary">
            <Plus className="size-4" /> Add product
          </Link>
        }
      />

      <form className="mb-6 flex flex-wrap gap-2" action="/admin/products">
        {showArchived && <input type="hidden" name="archived" value="1" />}
        <div className="relative min-w-0 flex-1 basis-60">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <input name="q" defaultValue={q} placeholder="Search products…" className="field pl-10" aria-label="Search products" />
        </div>
        <button className="btn btn-outline">Search</button>
        {q && <Link href={showArchived ? "/admin/products?archived=1" : "/admin/products"} className="btn btn-ghost">Clear</Link>}
      </form>

      {showArchived && (
        <p className="mb-4 rounded-xl bg-sand px-4 py-3 text-[0.95rem]">
          These products are archived — hidden from the shop but kept for your records.{" "}
          <Link href="/admin/products" className="font-medium text-burgundy underline underline-offset-2">Back to current products</Link>
        </p>
      )}

      {list.length === 0 && <Empty>{needle ? "No products match that search." : showArchived ? "Nothing archived." : "No products yet."}</Empty>}

      <div className="space-y-8">
        {cats.map((c) => {
          const group = list.filter((p) => p.categoryId === c.id);
          if (!group.length) return null;
          const hidden = !c.visibleIL && !c.visibleUS;
          return (
            <section key={c.id} id={`collection-${c.id}`} className="scroll-mt-20">
              <div className="mb-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <h2 className="text-2xl">{c.name}</h2>
                <span className="text-sm text-muted">{group.length} product{group.length === 1 ? "" : "s"}</span>
                {hidden && (
                  <Link href="/admin/collections" className="badge badge-gold">Collection hidden — switch on in Collections</Link>
                )}
              </div>
              <ul className="card divide-y divide-line overflow-hidden">
                {group.map((p) => (
                  <li key={p.id}>
                    <Link href={`/admin/products/${p.id}`} className="flex items-center gap-3 px-3 py-3 hover:bg-sand/50 sm:gap-4 sm:px-4">
                      <Thumb src={p.imageUrl} fit={p.imageFit} size={60} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[1.05rem] font-medium leading-snug">
                          {p.name}
                          {p.featured && <span className="ml-2 align-middle text-xs font-normal text-honey-deep">★ featured</span>}
                        </span>
                        <span className="mt-1 flex flex-wrap gap-1.5">
                          <RegionChip p={p} region="IL" />
                          <RegionChip p={p} region="US" />
                        </span>
                      </span>
                      <span className="shrink-0 text-right text-[0.95rem] tabular-nums leading-tight">
                        {p.priceIL != null && <span className="block font-medium">{formatMoney(p.priceIL, "IL")}</span>}
                        {p.priceUS != null && <span className="block text-muted">{formatMoney(p.priceUS, "US")}</span>}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>

      {!showArchived && archivedCount > 0 && (
        <p className="mt-8 text-sm text-muted">
          <Link href="/admin/products?archived=1" className="underline underline-offset-4 hover:text-burgundy">
            See {archivedCount} archived product{archivedCount === 1 ? "" : "s"}
          </Link>
        </p>
      )}
    </div>
  );
}
