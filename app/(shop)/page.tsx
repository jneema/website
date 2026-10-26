import Link from "next/link";
import { IoArrowForward } from "react-icons/io5";
import { ProductGrid } from "@/components/ProductGrid";
import { discount } from "@/components/Price";
import { ProductImage } from "@/components/ProductImage";
import { TrustBar } from "@/components/TrustBar";
import { getProducts } from "@/lib/catalog";
import { getCategories } from "@/lib/categories";
import { formatPrice } from "@/lib/data";
import { servedRegions } from "@/lib/delivery";

export default async function Home() {
  const [products, categories] = await Promise.all([
    getProducts(),
    getCategories(),
  ]);
  const tagged = (tag: string) => products.filter((p) => p.tags?.includes(tag));
  const byCategory = (slug: string) =>
    products.filter((p) => p.category === slug);
  const sale = products.filter((p) => p.oldPrice);
  // Hero: the biggest in-stock deals with photos. With no deals on, best
  // sellers instead, and then the best sellers row below is left out.
  const withPhoto = products.filter((p) => p.image && p.stock > 0);
  const deals = withPhoto
    .filter((p) => p.oldPrice)
    .sort((a, b) => discount(b) - discount(a));
  const picks = (
    deals.length
      ? deals
      : withPhoto.filter((p) => p.tags?.includes("best-seller"))
  ).slice(0, 4);
  // Best sellers row: whatever the hero isn't already showing.
  const bestSellers = tagged("best-seller").filter((p) => !picks.includes(p));

  return (
    <>
      {/* One panel: the pitch on the left, real best sellers on the right. */}
      <section className="flex flex-col gap-8 overflow-hidden rounded-3xl bg-accent/[0.06] p-5 sm:p-8 lg:grid lg:grid-cols-[1fr_1.2fr] lg:items-center lg:gap-12 lg:p-12">
        <div className="flex flex-col items-start gap-4 sm:gap-5">
          <p className="text-sm font-semibold text-accent">
            Same-day delivery in {servedRegions[0]}
          </p>
          <h1 className="text-4xl font-bold tracking-tight text-balance sm:text-5xl">
            Home essentials at fair prices.
          </h1>
          <p className="max-w-md text-neutral-600 sm:text-lg">
            Kitchen appliances, bedding, fitness gear and more, brought to your
            door. Pay with M-Pesa when you order.
          </p>
          <Link
            href="/category/all"
            className="mt-1 w-full rounded-xl bg-accent px-7 py-3.5 text-center font-semibold text-white transition hover:brightness-110 sm:w-auto"
          >
            Shop all products
          </Link>
        </div>

        {picks.length > 0 && (
          <div className="flex flex-col gap-3">
            <div className="flex items-baseline justify-between gap-4">
              <p className="text-sm font-semibold text-neutral-500">
                {deals.length ? "On offer now" : "Best sellers this week"}
              </p>
              {deals.length > 0 && (
                <Link
                  href="/category/sale"
                  className="group flex items-center gap-1 text-sm font-semibold text-accent"
                >
                  See all {sale.length}
                  <IoArrowForward
                    className="h-3.5 w-3.5 transition group-hover:translate-x-0.5"
                    aria-hidden
                  />
                </Link>
              )}
            </div>
            {/* A swipeable row on phones; three tiles in a row from lg up. */}
            <ul className="no-scrollbar -mx-5 flex snap-x scroll-px-5 gap-3 overflow-x-auto px-5 sm:-mx-8 sm:scroll-px-8 sm:px-8 lg:mx-0 lg:grid lg:grid-cols-3 lg:gap-4 lg:overflow-visible lg:px-0">
              {picks.map((p, i) => (
                <li
                  key={p.slug}
                  className="w-40 shrink-0 snap-start sm:w-48 lg:w-auto lg:[&:nth-child(4)]:hidden"
                >
                  <Link
                    href={`/product/${p.slug}`}
                    className="group block rounded-2xl bg-white p-2 shadow-sm transition hover:shadow-md"
                  >
                    <div className="relative aspect-square overflow-hidden rounded-xl bg-neutral-100 lg:aspect-[4/5]">
                      <ProductImage
                        product={p}
                        priority={i < 2}
                        sizes="(min-width: 1024px) 18vw, 192px"
                        className="transition duration-500 group-hover:scale-105"
                      />
                      {p.oldPrice && (
                        <span className="absolute top-2 left-2 rounded-md bg-red-600 px-2 py-0.5 text-xs font-bold text-white">
                          −{discount(p)}%
                        </span>
                      )}
                    </div>
                    <div className="px-1 pt-2 pb-1">
                      <p className="truncate text-sm text-neutral-700">
                        {p.name}
                      </p>
                      {/* The badge shows the saving, so just today's price. */}
                      <p className="text-sm font-semibold">
                        {formatPrice(p.price)}
                      </p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <TrustBar />
      {deals.length > 0 && bestSellers.length > 0 && (
        <ProductGrid
          title="Best sellers"
          subtitle="What everyone's buying this week"
          products={bestSellers}
          limit={4}
        />
      )}

      <ProductGrid
        title="New arrivals"
        subtitle="Fresh on the shelves"
        products={tagged("new")}
        limit={4}
      />
      {categories.map((c) => (
        <ProductGrid
          key={c.slug}
          title={c.name}
          href={`/category/${c.slug}`}
          products={byCategory(c.slug)}
          limit={4}
        />
      ))}
    </>
  );
}
