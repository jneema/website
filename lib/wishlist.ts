import { cookies } from "next/headers";
import { query } from "./db";

// Saved products: per customer account, or in a cookie for guests until they
// sign in.

const GUEST_COOKIE = "saved";
const GUEST_MAX = 100;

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

/** A guest's saved slugs, newest first. */
export async function guestSlugs() {
  const raw = (await cookies()).get(GUEST_COOKIE)?.value ?? "";
  return raw
    .split(",")
    .filter((s) => /^[a-z0-9-]{1,120}$/.test(s))
    .slice(0, GUEST_MAX);
}

export async function setGuestSaved(slug: string, saved: boolean) {
  const rest = (await guestSlugs()).filter((s) => s !== slug);
  const next = saved ? [slug, ...rest].slice(0, GUEST_MAX) : rest;
  (await cookies()).set(GUEST_COOKIE, next.join(","), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 365 * 86400,
  });
}

/** Saved slugs for whoever is browsing: their account if signed in, else the cookie. */
export async function savedSlugs(customerId?: string) {
  return customerId ? wishlistSlugs(customerId) : guestSlugs();
}

/** On sign-in, moves a guest's saved items onto their account. */
export async function moveGuestSaved(customerId: string) {
  const slugs = await guestSlugs();
  if (!slugs.length) return;
  // Oldest first, so the newest guest save ends up newest on the account too.
  for (const slug of slugs.reverse()) await setSaved(customerId, slug, true);
  (await cookies()).delete(GUEST_COOKIE);
}
