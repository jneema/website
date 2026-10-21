import Link from "next/link";
import { IoArrowForward, IoFlashOutline } from "react-icons/io5";
import { CategoryTiles } from "@/components/CategoryTiles";
import { ProductGrid } from "@/components/ProductGrid";
import { discount } from "@/components/Price";
import { ProductImage } from "@/components/ProductImage";
import { TrustBar } from "@/components/TrustBar";
import { getProducts } from "@/lib/catalog";
import { getCategories } from "@/lib/categories";
import { formatPrice } from "@/lib/data";

export default async function Home() {
  const [products, categories] = await Promise.all([
    getProducts(),
    getCategories(),
  ]);
  const tagged = (tag: string) => products.filter((p) => p.tags?.includes(tag));
  const byCategory = (slug: string) =>
    products.filter((p) => p.category === slug);
  // Hero: the priciest best seller in stock that has a photo.
  const featured = tagged("best-seller")
    .filter((p) => p.image && p.stock > 0)
    .sort((a, b) => b.price - a.price)[0];
  const sale = products.filter((p) => p.oldPrice);

  return (
    <>
      <section className="relative overflow-hidden rounded-3xl bg-neutral-900 text-white">
        <div className="grid items-center gap-8 p-6 sm:p-10 lg:grid-cols-2 lg:p-14">
          <div className="relative z-10 flex flex-col items-start gap-5">
            <span className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-accent">
              <IoFlashOutline className="h-4 w-4" aria-hidden /> Weekly deals
              are live
            </span>
            <h1 className="text-3xl font-bold leading-tight tracking-tight sm:text-5xl">
              Everything your home needs,{" "}
              <span className="text-accent">in one place.</span>
            </h1>
            <p className="max-w-md text-neutral-300">
              Kitchen appliances, bedding, fitness gear and more — at honest
              prices, delivered to your door.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/category/sale"
                className="flex items-center gap-2 rounded-xl bg-accent px-6 py-3 font-semibold transition hover:brightness-110"
              >
                Shop deals <IoArrowForward className="h-4 w-4" aria-hidden />
              </Link>
              <Link
                href="/category/all"
                className="rounded-xl border border-white/20 px-6 py-3 font-semibold transition hover:bg-white/10"
              >
                Browse all
              </Link>
            </div>
          </div>
          {featured && (
            <Link
              href={`/product/${featured.slug}`}
              className="group relative hidden aspect-[4/3] overflow-hidden rounded-2xl lg:block"
            >
              <ProductImage
                product={featured}
                priority
                sizes="50vw"
                size="lg"
                className="transition duration-700 group-hover:scale-105"
              />
              <div className="absolute bottom-4 left-4 rounded-xl bg-white/95 px-4 py-3 text-neutral-900 shadow-lg backdrop-blur">
                <p className="text-xs text-neutral-500">Featured</p>
                <p className="font-semibold">{featured.name}</p>
                <p className="text-sm font-bold text-accent">
                  {formatPrice(featured.price)}
                </p>
              </div>
            </Link>
          )}
        </div>
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-accent/30 blur-3xl" />
      </section>

      <TrustBar />
      <CategoryTiles categories={categories} products={products} />
      <ProductGrid
        title="Best sellers"
        subtitle="What everyone's buying this week"
        products={tagged("best-seller")}
        limit={4}
      />

      {sale.length > 0 && (
        <section className="flex flex-col items-start justify-between gap-4 rounded-3xl bg-accent p-6 text-white sm:flex-row sm:items-center sm:p-10">
          <div>
            <p className="text-sm font-medium uppercase tracking-widest text-white/80">
              Limited time
            </p>
            <h2 className="mt-1 text-2xl font-bold sm:text-3xl">
              Up to {Math.max(...sale.map(discount))}% off on {sale.length}{" "}
              items
            </h2>
          </div>
          <Link
            href="/category/sale"
            className="flex items-center gap-2 rounded-xl bg-white px-6 py-3 font-semibold text-accent transition hover:bg-neutral-100"
          >
            View offers <IoArrowForward className="h-4 w-4" aria-hidden />
          </Link>
        </section>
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
