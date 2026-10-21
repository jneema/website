import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/PageHeader";
import { ProductGrid } from "@/components/ProductGrid";
import { SortBar, sortProducts } from "@/components/SortBar";
import { byCategory, getProducts, onSale } from "@/lib/catalog";
import { getCategory } from "@/lib/categories";
import type { Product } from "@/lib/data";

// Virtual collections that aren't real categories.
const collections: Record<
  string,
  { name: string; list: () => Promise<Product[]> }
> = {
  all: { name: "All Products", list: () => getProducts() },
  sale: { name: "Deals & Offers", list: onSale },
};

const title = async (slug: string) =>
  collections[slug]?.name ?? (await getCategory(slug))?.name;

async function resolve(slug: string) {
  const name = await title(slug);
  if (!name) return;
  return { name, list: await (collections[slug]?.list() ?? byCategory(slug)) };
}

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ sort?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: await title((await params).slug) };
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const { sort } = await searchParams;
  const page = await resolve(slug);
  if (!page) notFound();

  return (
    <>
      <PageHeader
        title={page.name}
        count={page.list.length}
        crumbs={[{ label: page.name }]}
      >
        <SortBar basePath={`/category/${slug}`} current={sort} />
      </PageHeader>
      <ProductGrid products={sortProducts(page.list, sort)} />
    </>
  );
}
