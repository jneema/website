import Link from "next/link";
import type { Product } from "@/lib/data";

const options = [
  { key: "", label: "Featured" },
  { key: "price-asc", label: "Lowest price" },
  { key: "price-desc", label: "Highest price" },
];

// Server-rendered sorting via ?sort= — no client state needed.
export function SortBar({
  basePath,
  current,
}: {
  basePath: string;
  current?: string;
}) {
  return (
    <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 text-sm sm:mx-0 sm:px-0">
      {options.map((o) => (
        <Link
          key={o.key}
          href={o.key ? `${basePath}?sort=${o.key}` : basePath}
          className={`shrink-0 rounded-full border px-4 py-1.5 transition ${
            (current ?? "") === o.key
              ? "border-neutral-900 bg-neutral-900 text-white"
              : "border-neutral-300 bg-white hover:border-neutral-900"
          }`}
        >
          {o.label}
        </Link>
      ))}
    </div>
  );
}

export function sortProducts(list: Product[], sort?: string) {
  if (sort === "price-asc") return [...list].sort((a, b) => a.price - b.price);
  if (sort === "price-desc") return [...list].sort((a, b) => b.price - a.price);
  return list;
}
