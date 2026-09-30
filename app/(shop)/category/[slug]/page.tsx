import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/PageHeader";
import { ProductGrid } from "@/components/ProductGrid";
import { SortBar, sortProducts } from "@/components/SortBar";
import { byCategory, categories, getCategory, products } from "@/lib/data";

// Virtual collections that aren't real categories.
const collections: Record<string, { name: string; list: () => typeof products }> = {
  all: { name: "All Products", list: () => products },
  sale: { name: "Deals & Offers", list: () => products.filter((p) => p.oldPrice) },
};

const resolve = (slug: string) => {
  const collection = collections[slug];
  if (collection) return { name: collection.name, list: collection.list() };
  const category = getCategory(slug);
  return category && { name: category.name, list: byCategory(slug) };
};

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ sort?: string }> };

export function generateStaticParams() {
  return [...Object.keys(collections), ...categories.map((c) => c.slug)].map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: resolve((await params).slug)?.name };
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const { sort } = await searchParams;
  const page = resolve(slug);
  if (!page) notFound();

  return (
    <>
      <PageHeader title={page.name} count={page.list.length} crumbs={[{ label: page.name }]}>
        <SortBar basePath={`/category/${slug}`} current={sort} />
      </PageHeader>
      <ProductGrid products={sortProducts(page.list, sort)} />
    </>
  );
}
