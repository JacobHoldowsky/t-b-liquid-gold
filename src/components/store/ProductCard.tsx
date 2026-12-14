"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, Plus } from "lucide-react";
import type { ShopProduct } from "@/lib/catalog";
import { formatMoney } from "@/lib/region";
import { sizeFor } from "@/lib/size";
import { Photo } from "./Photo";
import { useStore } from "./StoreProvider";

export function ProductCard({ product, priority = false }: { product: ShopProduct; priority?: boolean }) {
  const { region, add } = useStore();
  const [added, setAdded] = useState(false);
  const needsChoices = (product.flavorSlots > 0 && !product.allFlavors) || product.minQty > 1;
  const href = `/product/${product.slug}`;

  function quickAdd() {
    add(product, 1, product.allFlavors ? ["All flavors"] : []);
    setAdded(true);
    setTimeout(() => setAdded(false), 1600);
  }

  return (
    <article className="group relative flex flex-col">
      <Link href={href} className="block" aria-label={product.name}>
        <Photo
          src={product.imageUrl}
          alt={product.name}
          fit={product.imageFit}
          priority={priority}
          zoom
          className="aspect-square rounded-2xl"
        />
      </Link>
      {!product.available ? (
        <span className="badge absolute left-3 top-3 bg-ink/85 text-paper">Sold out</span>
      ) : product.lowStock != null ? (
        <span className="badge badge-gold absolute left-3 top-3">Only {product.lowStock} left</span>
      ) : null}

      <div className="mt-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-[1.35rem] leading-tight">
            <Link href={href} className="hover:text-burgundy">
              {product.name}
            </Link>
          </h3>
          <p className="mt-1 text-sm text-muted">
            <span className="font-medium text-ink">{formatMoney(product.price, region)}</span>
            {product.size ? <span> · {sizeFor(product.size, region)}</span> : null}
            {product.minQty > 1 ? <span> · min. {product.minQty}</span> : null}
          </p>
        </div>
        {product.available ? (
          needsChoices ? (
            <Link
              href={href}
              className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line bg-paper text-ink transition hover:border-burgundy hover:bg-burgundy hover:text-paper"
              aria-label={`Choose options for ${product.name}`}
              title="Choose flavors"
            >
              <Plus size={18} />
            </Link>
          ) : (
            <button
              type="button"
              onClick={quickAdd}
              className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line bg-paper text-ink transition hover:border-burgundy hover:bg-burgundy hover:text-paper data-[added=true]:border-leaf data-[added=true]:bg-leaf data-[added=true]:text-white"
              data-added={added}
              aria-label={`Add ${product.name} to cart`}
              title="Add to cart"
            >
              {added ? <Check size={18} /> : <Plus size={18} />}
            </button>
          )
        ) : null}
      </div>
    </article>
  );
}
