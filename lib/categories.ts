import { cache } from "react";
import { connection } from "next/server";
import { query } from "./db";

// Shop categories, managed in /admin/categories. Each has an icon from components/CategoryIcon.

export type Category = {
  slug: string;
  name: string;
  icon: string;
  position: number;
};

/** All categories in menu order. Cached per request: the header, footer and page all ask. */
export const getCategories = cache(async () => {
  await connection();
  return query<Category>(
    `select slug, name, icon, position from categories order by position, name`,
  );
});

export const getCategory = async (slug: string) =>
  (await getCategories()).find((c) => c.slug === slug);

export async function categoryCounts() {
  const rows = await query<{ category: string; n: number }>(
    `select category, count(*)::int as n from products group by category`,
  );
  return Object.fromEntries(rows.map((r) => [r.category, r.n])) as Record<
    string,
    number
  >;
}

export async function createCategory(
  c: Pick<Category, "slug" | "name" | "icon">,
) {
  const rows = await query(
    `insert into categories (slug, name, icon, position) values ($1, $2, $3, (select coalesce(max(position), -1) + 1 from categories))
     on conflict do nothing returning slug`,
    [c.slug, c.name, c.icon],
  );
  return rows.length > 0;
}

export async function updateCategory(
  slug: string,
  c: Pick<Category, "name" | "icon">,
) {
  await query(`update categories set name = $2, icon = $3 where slug = $1`, [
    slug,
    c.name,
    c.icon,
  ]);
}

/** Swaps a category with its neighbour above (-1) or below (+1). */
export async function moveCategory(slug: string, direction: -1 | 1) {
  const list = await query<Category>(
    `select slug, position from categories order by position, name`,
  );
  const i = list.findIndex((c) => c.slug === slug);
  const j = i + direction;
  if (i < 0 || j < 0 || j >= list.length) return;
  [list[i], list[j]] = [list[j], list[i]];
  for (const [n, c] of list.entries())
    await query(`update categories set position = $2 where slug = $1`, [
      c.slug,
      n,
    ]);
}

/** Refuses while products still use it. Returns how many do. */
export async function deleteCategory(slug: string) {
  const [{ n }] = await query<{ n: number }>(
    `select count(*)::int as n from products where category = $1`,
    [slug],
  );
  if (n === 0) await query(`delete from categories where slug = $1`, [slug]);
  return n;
}
