import { query } from "./db";

// Saved products, per customer account.

export async function wishlistSlugs(customerId: string) {
  const rows = await query<{ product_slug: string }>(
    `select product_slug from wishlist where customer_id = $1 order by created_at desc`,
    [customerId],
  );
  return rows.map((r) => r.product_slug);
}

export async function setSaved(
  customerId: string,
  slug: string,
  saved: boolean,
) {
  if (saved)
    await query(
      `insert into wishlist (customer_id, product_slug) values ($1, $2) on conflict do nothing`,
      [customerId, slug],
    );
  else
    await query(
      `delete from wishlist where customer_id = $1 and product_slug = $2`,
      [customerId, slug],
    );
}
