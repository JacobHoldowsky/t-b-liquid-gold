import Link from "next/link";
import { asc } from "drizzle-orm";
import { ArrowLeft } from "lucide-react";
import { db } from "@/db";
import { categories } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { PageHeader } from "../../../_components/bits";
import { ProductForm } from "../product-form";

export const metadata = { title: "Add product" };

export default async function NewProductPage() {
  await requireAdmin();
  const cats = await db.select({ id: categories.id, name: categories.name }).from(categories).orderBy(asc(categories.sortOrder));
  return (
    <div>
      <Link href="/admin/products" className="mb-4 inline-flex min-h-10 items-center gap-1.5 text-sm text-muted hover:text-burgundy">
        <ArrowLeft className="size-4" /> All products
      </Link>
      <PageHeader title="Add a product" />
      <ProductForm categories={cats} />
    </div>
  );
}
