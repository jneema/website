import type { Metadata } from "next";
import { PageHeader } from "@/components/PageHeader";
import { ProductGrid } from "@/components/ProductGrid";
import { search } from "@/lib/catalog";

export const metadata: Metadata = { title: "Search" };

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q = "" } = await searchParams;
  const results = q.trim() ? await search(q.trim()) : [];

  return (
    <>
      <PageHeader
        title={q.trim() ? `Results for “${q}”` : "Search"}
        count={q.trim() ? results.length : undefined}
        crumbs={[{ label: "Search" }]}
      />
      <ProductGrid products={results} />
    </>
  );
}
