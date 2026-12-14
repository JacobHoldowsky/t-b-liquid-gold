import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getRegion } from "@/lib/region-server";
import { getCategoryWithProducts, getVisibleCategories } from "@/lib/queries";
import { regionInfo } from "@/lib/region";
import { ProductCard } from "@/components/store/ProductCard";

type Props = { params: Promise<{ category: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category } = await params;
  const data = await getCategoryWithProducts(category, await getRegion());
  if (!data) return { title: "Shop" };
  return { title: data.category.name, description: data.category.intro || data.category.tagline };
}

export default async function CategoryPage({ params }: Props) {
  const { category: slug } = await params;
  const region = await getRegion();
  const [data, all] = await Promise.all([getCategoryWithProducts(slug, region), getVisibleCategories(region)]);
  if (!data) notFound();
  const { category, products } = data;

  return (
    <div className="container-page pt-10 md:pt-16">
      <nav aria-label="Collections" className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-2 md:mx-0 md:px-0">
        {all.map((c) => (
          <Link
            key={c.id}
            href={`/shop/${c.slug}`}
            aria-current={c.slug === slug ? "page" : undefined}
            className={`whitespace-nowrap rounded-full border px-4 py-2 text-sm transition ${
              c.slug === slug ? "border-burgundy bg-burgundy text-paper" : "border-line bg-paper text-ink hover:border-burgundy"
            }`}
          >
            {c.name}
          </Link>
        ))}
      </nav>

      <header className="mt-8 max-w-2xl md:mt-12">
        <p className="eyebrow">{category.tagline}</p>
        <h1 className="mt-3 text-5xl md:text-7xl">{category.name}</h1>
        {category.intro ? <p className="mt-5 text-lg leading-relaxed text-muted">{category.intro}</p> : null}
      </header>
      {category.notice ? (
        <p className="mt-6 max-w-2xl rounded-2xl border border-honey-soft bg-honey-soft/40 px-5 py-3.5 text-sm text-ink/80">{category.notice}</p>
      ) : null}

      {region === "US" && slug === "gift-packages" ? (
        <p className="mt-3 max-w-2xl px-1 text-sm text-muted">
          <strong className="text-ink">Kashrus note for US customers:</strong> our honey jars are imported from Israel under the hashgacha of Vaad Hakashrus
          Rabbi Shmuel Weiner. Gift packages on the US shop are not included under this hashgacha — each one lists the hashgacha of its items. Please review
          before ordering.
        </p>
      ) : null}

      {products.length ? (
        <div className="mt-12 grid grid-cols-2 gap-x-4 gap-y-12 md:gap-x-6 lg:grid-cols-3 xl:grid-cols-4">
          {products.map((p, i) => (
            <ProductCard key={p.id} product={p} priority={i < 4} />
          ))}
        </div>
      ) : (
        <div className="card mt-12 px-6 py-16 text-center">
          <p className="font-display text-3xl">Nothing available here right now</p>
          <p className="mt-2 text-muted">
            Please check back soon, or{" "}
            <a className="text-burgundy underline" href={regionInfo[region].whatsapp} target="_blank" rel="noopener noreferrer">
              message us on WhatsApp
            </a>
            .
          </p>
        </div>
      )}
    </div>
  );
}
