import type { Metadata } from "next";
import { PageHeader } from "@/components/PageHeader";
import { ProductGrid } from "@/components/ProductGrid";
import { bySlugs } from "@/lib/catalog";
import { requireCustomer } from "@/lib/customers";
import { wishlistSlugs } from "@/lib/wishlist";

export const metadata: Metadata = {
  title: "Saved items",
  robots: { index: false },
};

export default async function WishlistPage() {
  const customer = await requireCustomer("/account/wishlist");
  const slugs = await wishlistSlugs(customer.id);
  // Keep the order they were saved in (newest first); hidden or deleted products drop out.
  const products = (await bySlugs(slugs)).sort(
    (a, b) => slugs.indexOf(a.slug) - slugs.indexOf(b.slug),
  );
  return (
    <>
      <PageHeader
        title="Saved items"
        count={products.length}
        crumbs={[
          { label: "Account", href: "/account" },
          { label: "Saved items" },
        ]}
      />
      <ProductGrid
        products={products}
        empty="Nothing saved yet. Tap the heart on a product to keep it here."
      />
    </>
  );
}
