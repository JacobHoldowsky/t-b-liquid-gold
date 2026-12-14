import Link from "next/link";
import { asc, eq, sql } from "drizzle-orm";
import { ChevronDown, Lightbulb } from "lucide-react";
import { db } from "@/db";
import { categories, products } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { PageHeader } from "../../_components/bits";
import { ActionForm, Toggle } from "../../_components/ui";
import { saveCollection, setCollectionVisible } from "./actions";

export const metadata = { title: "Collections" };

export default async function CollectionsPage() {
  await requireAdmin();
  const [list, counts] = await Promise.all([
    db.select().from(categories).orderBy(asc(categories.sortOrder), asc(categories.name)),
    db
      .select({ categoryId: products.categoryId, n: sql<number>`count(*)::int` })
      .from(products)
      .where(eq(products.archived, false))
      .groupBy(products.categoryId),
  ]);
  const countOf = new Map(counts.map((c) => [c.categoryId, c.n]));

  return (
    <div>
      <PageHeader title="Collections" intro="The groups your gifts are sorted into. Each one has a switch for the Israel shop and one for the USA shop." />

      <div className="mb-6 flex gap-3 rounded-xl border border-honey/40 bg-honey-soft px-4 py-3.5 text-[0.95rem]">
        <Lightbulb className="mt-0.5 size-5 shrink-0 text-honey-deep" />
        <p>
          <strong className="font-semibold">Seasonal collections</strong> like Purim or Sponsor a Gift don&apos;t need to be deleted when the season ends. Just switch the whole collection off — everything
          inside it disappears from the shop — and switch it back on next year.
        </p>
      </div>

      <ul className="space-y-3">
        {list.map((c) => {
          const n = countOf.get(c.id) ?? 0;
          return (
            <li key={c.id} className="card overflow-hidden">
              <div className="flex flex-wrap items-center gap-x-6 gap-y-3 px-4 py-4">
                <div className="min-w-0 flex-1 basis-48">
                  <div className="font-display text-2xl leading-tight">{c.name}</div>
                  <Link href={`/admin/products#collection-${c.id}`} className="text-sm text-muted underline underline-offset-4 hover:text-burgundy">
                    {n} {n === 1 ? "product" : "products"}
                  </Link>
                </div>
                <div className="flex items-center gap-5 text-sm">
                  <label className="flex items-center gap-2">
                    <span className="text-muted">Israel</span>
                    <Toggle checked={c.visibleIL} size="lg" label={`Show ${c.name} in the Israel shop`} action={setCollectionVisible.bind(null, c.id, "IL")} />
                  </label>
                  <label className="flex items-center gap-2">
                    <span className="text-muted">USA</span>
                    <Toggle checked={c.visibleUS} size="lg" label={`Show ${c.name} in the USA shop`} action={setCollectionVisible.bind(null, c.id, "US")} />
                  </label>
                </div>
              </div>
              <details className="group border-t border-line">
                <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1 px-4 text-sm text-muted [&::-webkit-details-marker]:hidden">
                  Edit name and wording <ChevronDown className="size-4 transition-transform group-open:rotate-180" />
                </summary>
                <div className="border-t border-line bg-cream/50 px-4 py-5">
                  <ActionForm action={saveCollection}>
                    <input type="hidden" name="id" value={c.id} />
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="label" htmlFor={`c${c.id}-name`}>Name</label>
                        <input id={`c${c.id}-name`} name="name" className="field" defaultValue={c.name} maxLength={80} required />
                      </div>
                      <div>
                        <label className="label" htmlFor={`c${c.id}-tagline`}>Short tagline</label>
                        <input id={`c${c.id}-tagline`} name="tagline" className="field" defaultValue={c.tagline} maxLength={200} />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="label" htmlFor={`c${c.id}-intro`}>Introduction</label>
                        <textarea id={`c${c.id}-intro`} name="intro" className="field" rows={3} defaultValue={c.intro} />
                        <p className="hint mt-1">A sentence or two at the top of the collection&apos;s page.</p>
                      </div>
                      <div className="sm:col-span-2">
                        <label className="label" htmlFor={`c${c.id}-notice`}>Small print (optional)</label>
                        <textarea id={`c${c.id}-notice`} name="notice" className="field" rows={2} defaultValue={c.notice} placeholder="e.g. Order by March 1st for delivery before Purim." />
                      </div>
                      <div>
                        <label className="label" htmlFor={`c${c.id}-sort`}>Position in the menu</label>
                        <input id={`c${c.id}-sort`} name="sortOrder" className="field max-w-28" inputMode="numeric" defaultValue={c.sortOrder} />
                        <p className="hint mt-1">Lower numbers come first.</p>
                      </div>
                    </div>
                  </ActionForm>
                </div>
              </details>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
