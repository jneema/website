import type { MetadataRoute } from "next";
import { categories, products } from "@/lib/data";
import { helpPages } from "@/lib/pages";

export default function sitemap(): MetadataRoute.Sitemap {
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
