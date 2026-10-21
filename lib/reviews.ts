import { randomBytes } from "node:crypto";
import { query } from "./db";

// Product reviews. Only signed-in customers who bought the product can review it (one review
// each, which they can update). Admin can hide reviews in /admin/reviews.

export type Review = {
  id: string;
  product_slug: string;
  customer_id: string;
  author: string;
  rating: number;
  body: string | null;
  verified: boolean;
  hidden: boolean;
  created_at: Date;
  updated_at: Date;
};

export const productReviews = (slug: string) =>
  query<Review>(
    `select * from reviews where product_slug = $1 and not hidden order by created_at desc limit 50`,
    [slug],
  );

export async function reviewBy(customerId: string, slug: string) {
  const [r] = await query<Review>(
    `select * from reviews where customer_id = $1 and product_slug = $2`,
    [customerId, slug],
  );
  return r;
}

/** Adds or replaces the customer's review of a product. */
export async function saveReview(
  r: Pick<
    Review,
    "product_slug" | "customer_id" | "author" | "rating" | "body"
  >,
) {
  await query(
    `insert into reviews (id, product_slug, customer_id, author, rating, body, verified) values ($1, $2, $3, $4, $5, $6, true)
     on conflict (product_slug, customer_id) do update set author = excluded.author, rating = excluded.rating, body = excluded.body, updated_at = now()`,
    [
      `rev_${randomBytes(8).toString("hex")}`,
      r.product_slug,
      r.customer_id,
      r.author,
      r.rating,
      r.body,
    ],
  );
}

export async function listReviews({
  hidden,
  rating,
}: { hidden?: boolean; rating?: number } = {}) {
  const where: string[] = [];
  const params: unknown[] = [];
  if (hidden !== undefined) {
    params.push(hidden);
    where.push(`r.hidden = $${params.length}`);
  }
  if (rating) {
    params.push(rating);
    where.push(`r.rating = $${params.length}`);
  }
  return query<Review & { product_name: string | null; email: string | null }>(
    `select r.*, p.name as product_name, c.email from reviews r
     left join products p on p.slug = r.product_slug left join customers c on c.id = r.customer_id
     ${where.length ? "where " + where.join(" and ") : ""} order by r.created_at desc limit 200`,
    params,
  );
}

export async function setReviewHidden(id: string, hidden: boolean) {
  await query(`update reviews set hidden = $2 where id = $1`, [id, hidden]);
}

export async function deleteReview(id: string) {
  await query(`delete from reviews where id = $1`, [id]);
}
