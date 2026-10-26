import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { ProductGrid } from "@/components/ProductGrid";
import { bySlugs } from "@/lib/catalog";
import { getCustomer } from "@/lib/customers";
import { savedSlugs } from "@/lib/wishlist";

export const metadata: Metadata = {
  title: "Saved items",
  robots: { index: false },
};

export default async function SavedPage() {
  const customer = await getCustomer();
  const slugs = await savedSlugs(customer?.id);
  // Keep the order they were saved in (newest first); hidden or deleted products drop out.
  const products = (await bySlugs(slugs)).sort(
    (a, b) => slugs.indexOf(a.slug) - slugs.indexOf(b.slug),
  );
  return (
    <>
      <PageHeader
        title="Saved items"
        count={products.length}
        crumbs={[{ label: "Saved items" }]}
      >
        {!customer && products.length > 0 && (
          <p className="text-sm text-neutral-500">
            Saved on this device.{" "}
            <Link
              href="/account/login?next=/saved"
              className="font-medium text-accent hover:underline"
            >
              Sign in
            </Link>{" "}
            to keep them on your account.
          </p>
        )}
      </PageHeader>
      <ProductGrid
        products={products}
        empty="Nothing saved yet. Tap the heart on a product to keep it here."
      />
    </>
  );
}
