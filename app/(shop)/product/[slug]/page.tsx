import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  IoCardOutline,
  IoCarOutline,
  IoRefreshOutline,
  IoShieldCheckmarkOutline,
} from "react-icons/io5";
import { AddToCart } from "@/components/AddToCart";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { ExpandableText } from "@/components/ExpandableText";
import { discount, Price } from "@/components/Price";
import { ProductGrid } from "@/components/ProductGrid";
import { ProductImage } from "@/components/ProductImage";
import { ProductReviews } from "@/components/ProductReviews";
import { ScrollLink } from "@/components/ScrollLink";
import { Stars } from "@/components/Stars";
import { WishlistButton } from "@/components/WishlistProvider";
import { byCategory, getProduct } from "@/lib/catalog";
import { formatPrice, store } from "@/lib/data";
import { freeZones, minFee, servedRegions } from "@/lib/delivery";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await getProduct((await params).slug);
  if (!product) return {};
  return {
    title: product.name,
    openGraph: product.image ? { images: [product.image] } : undefined,
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) notFound();

  const category = product.categoryName
    ? { slug: product.category, name: product.categoryName }
    : { slug: "all", name: "All Products" };
  const related = (await byCategory(product.category)).filter(
    (p) => p.slug !== slug,
  );
  const description = product.description?.trim();
  const stock =
    product.stock === 0
      ? { label: "Out of stock", tone: "bg-neutral-100 text-neutral-600" }
      : product.stock <= 5
        ? { label: `Only ${product.stock} left`, tone: "bg-red-50 text-red-700" }
        : { label: "In stock", tone: "bg-emerald-50 text-emerald-700" };
  const perks = [
    {
      icon: IoCarOutline,
      title: `Delivery across ${servedRegions.join(", ")}`,
      text: freeZones.length
        ? `Free in ${freeZones.map((z) => z.name).join(", ")} · elsewhere from ${formatPrice(minFee)}, free over ${formatPrice(store.freeDeliveryOver)}`
        : `From ${formatPrice(minFee)} · free over ${formatPrice(store.freeDeliveryOver)}`,
    },
    {
      icon: IoCardOutline,
      title: "Pay with M-Pesa",
      text: "Instant prompt on your phone",
    },
    {
      icon: IoRefreshOutline,
      title: "7-day returns",
      text: "Changed your mind? Send it back",
    },
    {
      icon: IoShieldCheckmarkOutline,
      title: "Genuine products",
      text: "Sourced from trusted suppliers",
    },
  ];

  return (
    <>
      <Breadcrumbs
        items={[
          { label: category.name, href: `/category/${category.slug}` },
          { label: product.name },
        ]}
      />

      <div className="-mt-4 grid gap-8 sm:-mt-6 lg:grid-cols-2 lg:gap-14">
        <div className="relative aspect-square overflow-hidden rounded-3xl border border-neutral-200 bg-neutral-100 lg:sticky lg:top-40 lg:self-start">
          <ProductImage
            product={product}
            priority
            sizes="(max-width: 1024px) 100vw, 50vw"
            size="lg"
          />
          {discount(product) > 0 && (
            <span className="absolute left-4 top-4 rounded-lg bg-red-600 px-3 py-1 text-sm font-bold text-white">
              -{discount(product)}%
            </span>
          )}
        </div>

        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <p className="text-sm font-medium uppercase tracking-wide text-accent">
              {category.name}
            </p>
            <h1 className="text-2xl font-bold tracking-tight sm:text-4xl">
              {product.name}
            </h1>
            {product.rating ? (
              <ScrollLink
                to="reviews"
                className="flex w-fit items-center gap-2 text-sm text-neutral-600 hover:text-neutral-900"
              >
                <Stars value={product.rating.average} />
                <span className="font-medium text-neutral-900">
                  {product.rating.average.toFixed(1)}
                </span>
                <span className="underline-offset-2 hover:underline">
                  {product.rating.count}{" "}
                  {product.rating.count === 1 ? "review" : "reviews"}
                </span>
              </ScrollLink>
            ) : (
              <p className="flex items-center gap-2 text-sm text-neutral-500">
                <Stars value={0} className="h-4 w-4 opacity-50" />
                No reviews yet
              </p>
            )}
          </div>

          {/* Baseline-aligned, sized like Price's "Save" badge so they line up. */}
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-2">
            <Price product={product} large />
            <span
              className={`rounded px-2 py-0.5 text-sm font-semibold ${stock.tone}`}
            >
              {stock.label}
            </span>
          </div>

          <AddToCart
            product={product}
            large
            side={
              <WishlistButton slug={product.slug} name={product.name} large />
            }
          />

          {description && (
            <section className="flex flex-col gap-2 border-t border-neutral-200 pt-6">
              <h2 className="text-sm font-semibold">Description</h2>
              <ExpandableText text={description} className="text-neutral-600" />
            </section>
          )}

          {/* 1px gaps over a grey background draw the dividers. */}
          <ul className="grid gap-px overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-200 sm:grid-cols-2">
            {perks.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-3 bg-white p-4">
                <Icon className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden />
                <div>
                  <p className="text-sm font-semibold">{title}</p>
                  <p className="text-xs leading-relaxed text-neutral-500">
                    {text}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <ProductReviews product={product} />

      {related.length > 0 && (
        <ProductGrid
          title="You may also like"
          href={`/category/${category.slug}`}
          products={related}
          limit={4}
        />
      )}
    </>
  );
}
