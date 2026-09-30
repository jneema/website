import Link from "next/link";
import { AddToCart } from "./AddToCart";
import { discount, Price } from "./Price";
import { ProductImage } from "./ProductImage";
import { getCategory, type Product } from "@/lib/data";

export function ProductCard({ product }: { product: Product }) {
  const off = discount(product);
  const isNew = product.tags?.includes("new");

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white transition hover:border-neutral-300 hover:shadow-lg">
      <Link href={`/product/${product.slug}`} className="relative block aspect-square overflow-hidden bg-neutral-100">
        <ProductImage
          product={product}
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
          className={`transition duration-500 group-hover:scale-105 ${product.stock === 0 ? "opacity-50 grayscale" : ""}`}
        />
        <div className="absolute left-2 top-2 flex flex-col gap-1">
          {off > 0 && <span className="rounded-md bg-red-600 px-2 py-0.5 text-[11px] font-bold text-white">-{off}%</span>}
          {isNew && <span className="rounded-md bg-neutral-900 px-2 py-0.5 text-[11px] font-bold text-white">NEW</span>}
        </div>
        {product.stock > 0 && product.stock <= 5 && (
          <span className="absolute inset-x-2 bottom-2 rounded-md bg-white/90 px-2 py-1 text-center text-[11px] font-medium text-red-600 backdrop-blur">
            Only {product.stock} left
          </span>
        )}
      </Link>
      <div className="flex flex-1 flex-col gap-1.5 p-3 sm:p-4">
        <p className="text-[11px] font-medium uppercase tracking-wide text-neutral-400">
          {getCategory(product.category)?.name}
        </p>
        <Link href={`/product/${product.slug}`} className="line-clamp-2 text-sm font-medium leading-snug hover:text-accent">
          {product.name}
        </Link>
        <Price product={product} />
        <div className="mt-auto pt-2">
          <AddToCart product={product} />
        </div>
      </div>
    </article>
  );
}
