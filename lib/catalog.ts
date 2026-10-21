import { connection } from "next/server";
import type { Product } from "./data";
import { query } from "./db";

// Products in the database. Storefront reads only see active products;
// admin reads (`all: true`) include hidden ones.

export type AdminProduct = Product & {
  active: boolean;
  created_at: Date;
  updated_at: Date;
};

type Row = {
  slug: string;
  name: string;
  description: string | null;
  price: number;
  old_price: number | null;
  category: string;
  image: string | null;
  variants: string[] | null;
  stock: number;
  tags: string[] | null;
  active: boolean;
  created_at: Date;
  updated_at: Date;
  category_name: string | null;
  category_icon: string | null;
  rating_avg: number | null;
  rating_count: number;
};

const toProduct = (r: Row): AdminProduct => ({
  slug: r.slug,
  name: r.name,
  description: r.description ?? undefined,
  price: r.price,
  oldPrice: r.old_price ?? undefined,
  category: r.category,
  categoryName: r.category_name ?? undefined,
  categoryIcon: r.category_icon ?? undefined,
  rating: r.rating_count
    ? { average: Number(r.rating_avg), count: r.rating_count }
    : undefined,
  image: r.image ?? undefined,
  variants: r.variants?.length ? r.variants : undefined,
  stock: r.stock,
  tags: r.tags?.length ? r.tags : undefined,
  active: r.active,
  created_at: r.created_at,
  updated_at: r.updated_at,
});

// Each product comes with its category's name and icon and its review summary.
const SELECT = `select p.*, c.name as category_name, c.icon as category_icon, r.avg as rating_avg, coalesce(r.n, 0) as rating_count
  from products p
  left join categories c on c.slug = p.category
  left join (select product_slug, avg(rating)::float as avg, count(*)::int as n from reviews where not hidden group by product_slug) r on r.product_slug = p.slug`;
const ORDER = `order by p.created_at desc, p.position, p.name`;

// Product data is live (stock changes on every sale), so reading it opts the page into dynamic rendering.
async function select(where: string, params: unknown[] = []) {
  await connection();
  return (await query<Row>(`${SELECT} ${where} ${ORDER}`, params)).map(
    toProduct,
  );
}

export const getProducts = (opts: { all?: boolean } = {}) =>
  select(opts.all ? "" : "where p.active");

export async function getProduct(slug: string, opts: { all?: boolean } = {}) {
  const [p] = await select(
    `where p.slug = $1 ${opts.all ? "" : "and p.active"}`,
    [slug],
  );
  return p;
}

export const byCategory = (slug: string) =>
  select(`where p.active and p.category = $1`, [slug]);
export const byTag = (tag: string) =>
  select(`where p.active and p.tags @> jsonb_build_array($1::text)`, [tag]);
export const onSale = () =>
  select(`where p.active and p.old_price is not null`);
export const bySlugs = (slugs: string[]) =>
  select(`where p.active and p.slug = any(string_to_array($1, ','))`, [
    slugs.join(","),
  ]);
export const search = (q: string) =>
  select(
    `where p.active and (p.name ilike $1 or p.description ilike $1 or c.name ilike $1)`,
    [`%${q.replace(/[\\%_]/g, "\\$&")}%`],
  );

export type ProductInput = Omit<Product, "slug"> & { active: boolean };

export async function createProduct(slug: string, p: ProductInput) {
  const rows = await query(
    `insert into products (slug, name, description, price, old_price, category, image, variants, stock, tags, active)
     values ($1, $2, $3, $4, $5, $6, $7, $8::text::jsonb, $9, $10::text::jsonb, $11) on conflict do nothing returning slug`,
    [slug, ...fields(p)],
  );
  return rows.length > 0;
}

export async function updateProduct(slug: string, p: ProductInput) {
  await query(
    `update products set name = $2, description = $3, price = $4, old_price = $5, category = $6, image = $7,
       variants = $8::text::jsonb, stock = $9, tags = $10::text::jsonb, active = $11, updated_at = now() where slug = $1`,
    [slug, ...fields(p)],
  );
}

const fields = (p: ProductInput) => [
  p.name,
  p.description ?? null,
  p.price,
  p.oldPrice ?? null,
  p.category,
  p.image ?? null,
  p.variants?.length ? JSON.stringify(p.variants) : null,
  p.stock,
  p.tags?.length ? JSON.stringify(p.tags) : null,
  p.active,
];

export async function setActive(slug: string, active: boolean) {
  await query(
    `update products set active = $2, updated_at = now() where slug = $1`,
    [slug, active],
  );
}

export async function setStock(slug: string, stock: number) {
  await query(
    `update products set stock = $2, updated_at = now() where slug = $1`,
    [slug, stock],
  );
}

export async function deleteProduct(slug: string) {
  await query(`delete from products where slug = $1`, [slug]);
}

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_-]+/g, "-")
    .slice(0, 60)
    .replace(/-$/, "");

// Uploaded product photos: see lib/storage.ts.
export { imageTypes, MAX_IMAGE_BYTES, saveImage, deleteImage } from "./storage";
