import { CatalogProvider } from "@/components/CatalogProvider";
import { getProducts } from "@/lib/catalog";

export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  const products = (await getProducts()).map(
    ({ active, created_at, updated_at, description, ...p }) => p,
  );
  return <CatalogProvider products={products}>{children}</CatalogProvider>;
}
