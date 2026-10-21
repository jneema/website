import type { Metadata } from "next";
import Link from "next/link";
import { IoArrowBack } from "react-icons/io5";
import { getCategories } from "@/lib/categories";
import { ProductForm } from "../../../_components/ProductForm";

export const metadata: Metadata = { title: "Add product" };

export default async function NewProductPage() {
  return (
    <>
      <div className="flex flex-col gap-3">
        <Link
          href="/admin/products"
          className="flex w-fit items-center gap-1.5 text-sm text-neutral-500 hover:text-neutral-900"
        >
          <IoArrowBack className="h-4 w-4" aria-hidden /> Products
        </Link>
        <h1 className="text-2xl font-bold tracking-tight">Add product</h1>
      </div>
      <ProductForm categories={await getCategories()} />
    </>
  );
}
