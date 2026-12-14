import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { getRegion } from "@/lib/region-server";
import { getCategoryWithProducts, getFlavorNames, getShopProduct } from "@/lib/queries";
import { formatMoney } from "@/lib/region";
import { sizeFor } from "@/lib/size";
import { Photo } from "@/components/store/Photo";
import { AddToCart } from "@/components/store/AddToCart";
import { ProductCard } from "@/components/store/ProductCard";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await getShopProduct(slug, await getRegion());
  if (!product) return { title: "Not found" };
  return {
    title: product.name,
    description: product.description,
    openGraph: { images: product.imageUrl ? [product.imageUrl] : undefined },
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const region = await getRegion();
  const product = await getShopProduct(slug, region);
  if (!product) notFound();
  const [flavors, siblings] = await Promise.all([getFlavorNames(region), getCategoryWithProducts(product.categorySlug, region)]);
  const related = (siblings?.products ?? []).filter((p) => p.id !== product.id && p.available).slice(0, 4);

  return (
    <div className="container-page pt-6 md:pt-10">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm text-muted">
        <Link href="/" className="hover:text-burgundy">Home</Link>
        <ChevronRight size={14} />
        <Link href={`/shop/${product.categorySlug}`} className="hover:text-burgundy">{product.categoryName}</Link>
      </nav>

      <div className="mt-6 grid gap-8 md:grid-cols-2 md:gap-14">
        <Photo
          src={product.imageUrl}
          alt={product.name}
          fit={product.imageFit}
          priority
          sizes="(min-width: 768px) 50vw, 100vw"
          className="aspect-square rounded-3xl md:sticky md:top-28 md:aspect-[4/5]"
        />
        <div className="md:py-6">
          <p className="eyebrow">{product.categoryName}</p>
          <h1 className="mt-3 text-5xl md:text-6xl">{product.name}</h1>
          <p className="mt-4 flex items-baseline gap-3">
            <span className="font-display text-4xl text-burgundy">{formatMoney(product.price, region)}</span>
            {product.size ? <span className="text-muted">{sizeFor(product.size, region)}</span> : null}
          </p>
          {product.description ? <p className="mt-6 text-lg leading-relaxed text-ink/80">{product.description}</p> : null}

          <AddToCart key={`${product.id}-${region}`} product={product} flavors={flavors} />

          {product.notes ? (
            <div className="mt-10 border-t border-line pt-6">
              <h2 className="eyebrow">Good to know</h2>
              <p className="mt-3 text-[15px] leading-relaxed text-muted">{product.notes}</p>
            </div>
          ) : null}
        </div>
      </div>

      {related.length ? (
        <section className="pt-20 md:pt-28">
          <h2 className="text-4xl md:text-5xl">You may also like</h2>
          <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 md:gap-x-6 lg:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
