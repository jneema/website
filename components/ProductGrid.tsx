import Link from "next/link";
import { IoChevronForward, IoSearchOutline } from "react-icons/io5";
import { ProductCard } from "./ProductCard";
import type { Product } from "@/lib/data";

type Props = {
  products: Product[];
  title?: string;
  subtitle?: string;
  href?: string; // shows a "View all" link when set
  limit?: number;
  empty?: string; // message when there are no products
};

// Used everywhere a list of products appears: home rows, category, search.
export function ProductGrid({
  products,
  title,
  subtitle,
  href,
  limit,
  empty,
}: Props) {
  const shown = limit ? products.slice(0, limit) : products;

  return (
    <section className="flex flex-col gap-4">
      {title && (
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold sm:text-2xl">{title}</h2>
            {subtitle && (
              <p className="mt-0.5 text-sm text-neutral-500">{subtitle}</p>
            )}
          </div>
          {href && (
            <Link
              href={href}
              className="flex shrink-0 items-center gap-1 text-sm font-medium text-accent hover:underline"
            >
              View all <IoChevronForward className="h-4 w-4" aria-hidden />
            </Link>
          )}
        </div>
      )}
      {shown.length ? (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
          {shown.map((p) => (
            <ProductCard key={p.slug} product={p} />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-neutral-300 bg-white py-16 text-center">
          <IoSearchOutline className="h-10 w-10 text-neutral-300" aria-hidden />
          <p className="font-medium">{empty ?? "No products found"}</p>
          <Link
            href="/category/all"
            className="text-sm text-accent hover:underline"
          >
            Browse all products
          </Link>
        </div>
      )}
    </section>
  );
}
