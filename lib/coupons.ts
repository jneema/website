import { formatPrice } from "./data";
import { query } from "./db";

// Promo codes, managed in /admin/coupons. A coupon takes a percentage or a fixed amount off
// the items (not delivery). Uses are counted when an order is placed and given back if it
// expires unpaid or is cancelled (see lib/orders.ts).

export type Coupon = {
  code: string;
  kind: "percent" | "fixed";
  value: number;
  min_subtotal: number;
  max_uses: number | null;
  uses: number;
  once_per_customer: boolean;
  expires_at: Date | null;
  active: boolean;
  created_at: Date;
};

export const normalizeCode = (code: string) =>
  code.trim().toUpperCase().replace(/\s+/g, "");

export const describeCoupon = (
  c: Pick<Coupon, "kind" | "value" | "min_subtotal">,
) =>
  `${c.kind === "percent" ? `${c.value}% off` : `${formatPrice(c.value)} off`}${c.min_subtotal ? ` orders over ${formatPrice(c.min_subtotal)}` : ""}`;

export const discountFor = (
  c: Pick<Coupon, "kind" | "value">,
  subtotal: number,
) =>
  Math.min(
    subtotal,
    c.kind === "percent" ? Math.round((subtotal * c.value) / 100) : c.value,
  );

/**
 * Checks a code against the cart. `phone` enables the once-per-customer rule.
 * Returns the discount, or an error to show the shopper.
 */
export async function applyCoupon(
  rawCode: string,
  subtotal: number,
  phone?: string | null,
) {
  const code = normalizeCode(rawCode);
  const [c] = await query<Coupon & { expired: boolean }>(
    `select *, expires_at is not null and expires_at <= now() as expired from coupons where code = $1`,
    [code],
  );
  if (!c || !c.active) return { error: `“${code}” isn't a valid code.` };
  if (c.expired) return { error: `“${code}” has expired.` };
  if (c.max_uses !== null && c.uses >= c.max_uses)
    return { error: `“${code}” has been fully used.` };
  if (subtotal < c.min_subtotal)
    return {
      error: `“${code}” is for orders over ${formatPrice(c.min_subtotal)}.`,
    };
  if (c.once_per_customer && phone) {
    const [used] = await query(
      `select 1 from orders where coupon_code = $1 and phone = $2 and status not in ('cancelled', 'expired') limit 1`,
      [code, phone],
    );
    if (used) return { error: `You've already used “${code}”.` };
  }
  return { coupon: c, discount: discountFor(c, subtotal) };
}

export const listCoupons = () =>
  query<Coupon>(`select * from coupons order by active desc, created_at desc`);

export async function createCoupon(
  c: Omit<Coupon, "uses" | "created_at" | "active">,
) {
  const rows = await query(
    `insert into coupons (code, kind, value, min_subtotal, max_uses, once_per_customer, expires_at)
     values ($1, $2, $3, $4, $5, $6, $7) on conflict do nothing returning code`,
    [
      c.code,
      c.kind,
      c.value,
      c.min_subtotal,
      c.max_uses,
      c.once_per_customer,
      c.expires_at,
    ],
  );
  return rows.length > 0;
}

export async function setCouponActive(code: string, active: boolean) {
  await query(`update coupons set active = $2 where code = $1`, [code, active]);
}

/** Deletes an unused coupon; used ones are only deactivated so past orders still make sense. */
export async function deleteCoupon(code: string) {
  const [used] = await query(
    `select 1 from orders where coupon_code = $1 limit 1`,
    [code],
  );
  if (used) await setCouponActive(code, false);
  else await query(`delete from coupons where code = $1`, [code]);
}
