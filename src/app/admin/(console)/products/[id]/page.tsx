import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq, sql } from "drizzle-orm";
import { ArrowLeft, Copy, ExternalLink } from "lucide-react";
import { db } from "@/db";
import { categories, orderItems, products } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { PageHeader } from "../../../_components/bits";
import { ActionButton } from "../../../_components/ui";
import { deleteProduct, duplicateProduct, setArchived } from "../actions";
import { ProductForm } from "../product-form";

export const metadata = { title: "Edit product" };

export default async function EditProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ added?: string; copied?: string }>;
}) {
  await requireAdmin();
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const flags = await searchParams;
  const [product] = await db.select().from(products).where(eq(products.id, id));
  if (!product) notFound();
  const [cats, [{ count: orderCount }]] = await Promise.all([
    db.select({ id: categories.id, name: categories.name }).from(categories).orderBy(asc(categories.sortOrder)),
    db.select({ count: sql<number>`count(*)::int` }).from(orderItems).where(eq(orderItems.productId, id)),
  ]);

  return (
    <div>
      <Link href="/admin/products" className="mb-4 inline-flex min-h-10 items-center gap-1.5 text-sm text-muted hover:text-burgundy">
        <ArrowLeft className="size-4" /> All products
      </Link>
      <PageHeader
        title={product.name}
        actions={
          <>
            {!product.archived && (
              <a href={`/product/${product.slug}`} target="_blank" rel="noreferrer" className="btn btn-outline btn-sm">
                <ExternalLink className="size-4" /> See in shop
              </a>
            )}
            <ActionButton action={duplicateProduct.bind(null, product.id)}>
              <Copy className="size-4" /> Make a copy
            </ActionButton>
          </>
        }
      />

      {flags.added && <p className="mb-4 rounded-xl bg-leaf-soft px-4 py-3 text-[#2c5a37]">Product added. 🎉</p>}
      {flags.copied && (
        <p className="mb-4 rounded-xl bg-honey-soft px-4 py-3 text-[#7a5408]">
          This is a copy. It&apos;s hidden from both shops until you switch on “Sell in Israel” or “Sell in USA” below.
        </p>
      )}
      {product.archived && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-sand px-4 py-3">
          <span>This product is archived — customers can&apos;t see it.</span>
          <ActionButton action={setArchived.bind(null, product.id, false)} className="btn btn-primary btn-sm">Bring it back</ActionButton>
        </div>
      )}

      <ProductForm product={product} categories={cats} />

      {!product.archived && (
        <section className="mt-8 rounded-2xl border border-dashed border-line p-5">
          <h2 className="text-xl">Don&apos;t sell this any more?</h2>
          <p className="hint mb-3 mt-1">
            Archiving hides it from the shop but keeps it in past orders. You can bring it back any time.
            {orderCount === 0 ? " It has never been ordered, so you can also delete it completely." : ""}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <ActionButton action={setArchived.bind(null, product.id, true)} confirm={`Archive “${product.name}”? It will disappear from the shop.`}>
              Archive product
            </ActionButton>
            {orderCount === 0 && (
              <ActionButton action={deleteProduct.bind(null, product.id)} className="btn btn-danger btn-sm" confirm={`Delete “${product.name}” for good? This can't be undone.`}>
                Delete
              </ActionButton>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
