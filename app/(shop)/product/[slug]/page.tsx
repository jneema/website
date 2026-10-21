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
import { discount, Price } from "@/components/Price";
import { ProductGrid } from "@/components/ProductGrid";
import { ProductImage } from "@/components/ProductImage";
import { ProductReviews } from "@/components/ProductReviews";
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
        <div className="relative aspect-square overflow-hidden rounded-3xl border border-neutral-200 bg-neutral-100">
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
          <div className="flex flex-col gap-3">
            <p className="text-sm font-medium uppercase tracking-wide text-accent">
              {category.name}
            </p>
            <h1 className="text-2xl font-bold tracking-tight sm:text-4xl">
              {product.name}
            </h1>
            {product.rating && (
              <a
                href="#reviews"
                className="flex w-fit items-center gap-2 text-sm text-neutral-600 hover:underline"
              >
                <Stars value={product.rating.average} />{" "}
                {product.rating.average.toFixed(1)} · {product.rating.count}{" "}
                {product.rating.count === 1 ? "review" : "reviews"}
              </a>
            )}
            <Price product={product} large />
            <p
              className={`text-sm font-medium ${product.stock === 0 ? "text-neutral-500" : product.stock <= 5 ? "text-red-600" : "text-emerald-600"}`}
            >
              {product.stock === 0
                ? "Currently out of stock"
                : product.stock <= 5
                  ? `Hurry — only ${product.stock} left`
                  : "In stock, ready to ship"}
            </p>
          </div>

          {product.description && (
            <p className="whitespace-pre-line leading-relaxed text-neutral-600">
              {product.description}
            </p>
          )}

          <div className="flex flex-col gap-3 border-y border-neutral-200 py-6">
            <AddToCart product={product} large />
            <div className="w-fit">
              <WishlistButton slug={product.slug} name={product.name} large />
            </div>
          </div>

          <ul className="grid gap-4 sm:grid-cols-2">
            {perks.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-accent/10 text-accent">
                  <Icon className="h-5 w-5" aria-hidden />
                </span>
                <div>
                  <p className="text-sm font-semibold">{title}</p>
                  <p className="text-xs text-neutral-500">{text}</p>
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
