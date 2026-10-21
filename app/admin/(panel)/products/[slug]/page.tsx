import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { IoArrowBack, IoOpenOutline } from "react-icons/io5";
import { getProduct } from "@/lib/catalog";
import { getCategories } from "@/lib/categories";
import { ProductForm } from "../../../_components/ProductForm";
import { DeleteButton } from "../../../_components/DeleteButton";
import { fmtDateTime } from "../../../_components/format";
import { buttonClass } from "../../../_components/ui";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await getProduct((await params).slug, { all: true });
  return { title: product ? `Edit ${product.name}` : "Product" };
}

export default async function EditProductPage({ params }: Props) {
  const product = await getProduct((await params).slug, { all: true });
  if (!product) notFound();

  return (
    <>
      <div className="flex flex-col gap-3">
        <Link
          href="/admin/products"
          className="flex w-fit items-center gap-1.5 text-sm text-neutral-500 hover:text-neutral-900"
        >
          <IoArrowBack className="h-4 w-4" aria-hidden /> Products
        </Link>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              {product.name}
            </h1>
            <p className="mt-1 text-sm text-neutral-500">
              Last updated {fmtDateTime(product.updated_at)}
            </p>
          </div>
          <div className="flex gap-2">
            {product.active && (
              <Link
                href={`/product/${product.slug}`}
                target="_blank"
                className={buttonClass.secondary}
              >
                <IoOpenOutline className="h-4 w-4" aria-hidden /> View in store
              </Link>
            )}
            <DeleteButton slug={product.slug} name={product.name} />
          </div>
        </div>
      </div>

      <ProductForm product={product} categories={await getCategories()} />
    </>
  );
}
