import type { MetadataRoute } from "next";
import { getProducts } from "@/lib/catalog";
import { getCategories } from "@/lib/categories";
import { helpPages } from "@/lib/pages";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, categories] = await Promise.all([
    getProducts(),
    getCategories(),
  ]);
  const site = process.env.SITE_URL ?? "http://localhost:3000";
  const paths = [
    "/",
    "/delivery",
    "/category/all",
    "/category/sale",
    ...categories.map((c) => `/category/${c.slug}`),
    ...products.map((p) => `/product/${p.slug}`),
    ...Object.keys(helpPages).map((s) => `/help/${s}`),
  ];
  return paths.map((path) => ({ url: `${site}${path}` }));
}
