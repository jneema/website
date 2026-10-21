import Link from "next/link";
import { CategoryIcon } from "./CategoryIcon";
import type { Category } from "@/lib/categories";
import type { Product } from "@/lib/data";

export function CategoryTiles({
  categories,
  products,
}: {
  categories: Category[];
  products: Product[];
}) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-xl font-semibold sm:text-2xl">Shop by category</h2>
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
        {categories.map((c) => (
          <Link
            key={c.slug}
            href={`/category/${c.slug}`}
            className="group flex flex-col items-center gap-2 rounded-2xl border border-neutral-200 bg-white p-4 text-center transition hover:-translate-y-0.5 hover:border-accent hover:shadow-md sm:p-6"
          >
            <span className="grid h-12 w-12 place-items-center rounded-full bg-neutral-100 text-neutral-700 transition group-hover:bg-accent group-hover:text-white sm:h-14 sm:w-14">
              <CategoryIcon icon={c.icon} className="h-6 w-6 sm:h-7 sm:w-7" />
            </span>
            <span className="text-xs font-medium sm:text-sm">{c.name}</span>
            <span className="hidden text-xs text-neutral-500 sm:block">
              {products.filter((p) => p.category === c.slug).length} items
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
