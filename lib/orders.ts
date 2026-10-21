import { randomBytes, timingSafeEqual } from "node:crypto";
import { query, transaction, type Query } from "./db";

import { statusLabel, type OrderStatus } from "./order-status";

export { statuses, statusLabel, type OrderStatus } from "./order-status";

export type OrderItem = {
  slug: string;
  name: string;
  variant?: string;
  price: number;
  qty: number;
};

export type Order = {
  id: string;
  access_key: string;
  created_at: Date;
  name: string;
  phone: string;
  email: string | null;
  zone_id: string;
  address: string;
  notes: string | null;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  coupon_code: string | null;
  delivery_fee: number;
  total: number;
  status: OrderStatus;
  checkout_request_id: string | null;
  past_checkout_ids: string[];
  paid_checkout_id: string | null;
  payment_attempts: number;
  payment_error: string | null;
  payment_started_at: Date | null;
  mpesa_receipt: string | null;
  paid_at: Date | null;
  checked_at: Date | null;
  stock_held: boolean;
  customer_id: string | null;
  marketing_opt_in: boolean;
  reminder_sent_at: Date | null;
};

type NewOrder = Pick<
  Order,
  | "name"
  | "phone"
  | "email"
  | "zone_id"
  | "address"
  | "notes"
  | "items"
  | "subtotal"
  | "discount"
  | "coupon_code"
  | "delivery_fee"
  | "total"
  | "customer_id"
  | "marketing_opt_in"
>;

// Unpaid orders give their stock back this long after the last payment prompt.
export const HOLD_MINUTES = 30;

// Unambiguous characters for order numbers customers read out over the phone.
const ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const orderId = () =>
  "SC" +
  Array.from(randomBytes(8), (b) => ALPHABET[b % ALPHABET.length]).join("");

// ---- Stock -----------------------------------------------------------------
// An order holds its items from the moment it's placed (stock_held) until it's cancelled or
// expires unpaid. Every change locks the product rows, so two shoppers can't both get the last one.

/** Quantity per product. Variants of one product share its stock. */
function perProduct(items: OrderItem[]) {
  const totals = new Map<string, number>();
  for (const i of items) totals.set(i.slug, (totals.get(i.slug) ?? 0) + i.qty);
  return [...totals].sort(([a], [b]) => a.localeCompare(b)); // fixed lock order avoids deadlocks
}

/** Takes the items out of stock if there's enough of all of them. Returns why not, otherwise null. */
async function tryReserve(q: Query, items: OrderItem[]) {
  const wanted = perProduct(items);
  const rows = await q<{ slug: string; name: string; stock: number }>(
    `select slug, name, stock from products where slug = any(string_to_array($1, ',')) order by slug for update`,
    [wanted.map(([slug]) => slug).join(",")],
  );
  for (const [slug, qty] of wanted) {
    const p = rows.find((r) => r.slug === slug);
    if (!p) return "An item in the order no longer exists.";
    if (p.stock < qty)
      return p.stock > 0
        ? `Only ${p.stock} of ${p.name} left.`
        : `${p.name} is sold out.`;
  }
  for (const [slug, qty] of wanted)
    await q(
      `update products set stock = stock - $2, updated_at = now() where slug = $1`,
      [slug, qty],
    );
  return null;
}

async function restock(q: Query, items: OrderItem[]) {
  for (const [slug, qty] of perProduct(items))
    await q(
      `update products set stock = stock + $2, updated_at = now() where slug = $1`,
      [slug, qty],
    );
}

// A coupon use is counted while the order holds its stock, so expired orders give it back.
const couponUse = (q: Query, code: string | null, delta: 1 | -1) =>
  code
    ? q(`update coupons set uses = greatest(uses + $2, 0) where code = $1`, [
        code,
        delta,
      ])
    : Promise.resolve([]);

/** Releases an order's stock (and coupon use) if it holds any. Safe to call twice. */
async function releaseHold(q: Query, id: string) {
  const [o] = await q<Pick<Order, "items" | "coupon_code">>(
    `update orders set stock_held = false where id = $1 and stock_held returning items, coupon_code`,
    [id],
  );
  if (!o) return;
  await restock(q, o.items);
  await couponUse(q, o.coupon_code, -1);
}

/** Takes stock for an order that doesn't hold any. Returns why it couldn't, otherwise null. */
async function takeHold(q: Query, o: Order) {
  if (o.stock_held) return null;
  const problem = await tryReserve(q, o.items);
  if (problem) return problem;
  await q(`update orders set stock_held = true where id = $1`, [o.id]);
  await couponUse(q, o.coupon_code, 1);
  return null;
}

class CheckoutError extends Error {}

/**
 * Saves a new order and reserves its stock and coupon use in one transaction.
 * Returns `{ error }` when an item ran out or the coupon is used up meanwhile.
 */
export async function createOrder(
  o: NewOrder,
): Promise<
  { order: Order; error?: undefined } | { error: string; order?: undefined }
> {
  try {
    const order = await transaction(async (q) => {
      if (o.coupon_code) {
        const [ok] = await q(
          `update coupons set uses = uses + 1 where code = $1 and active and (max_uses is null or uses < max_uses)
             and (expires_at is null or expires_at > now()) returning code`,
          [o.coupon_code],
        );
        if (!ok)
          throw new CheckoutError(
            `Coupon ${o.coupon_code} is no longer available. Remove it and try again.`,
          );
      }
      const problem = await tryReserve(q, o.items);
      if (problem)
        throw new CheckoutError(`${problem} Please update your cart.`);
      const [row] = await q<Order>(
        `insert into orders (id, access_key, name, phone, email, zone_id, address, notes, items, subtotal, discount, coupon_code,
           delivery_fee, total, customer_id, marketing_opt_in, stock_held)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9::text::jsonb, $10, $11, $12, $13, $14, $15, $16, true) returning *`,
        [
          orderId(),
          randomBytes(16).toString("hex"),
          o.name,
          o.phone,
          o.email,
          o.zone_id,
          o.address,
          o.notes,
          JSON.stringify(o.items),
          o.subtotal,
          o.discount,
          o.coupon_code,
          o.delivery_fee,
          o.total,
          o.customer_id,
          o.marketing_opt_in,
        ],
      );
      return row;
    });
    return { order };
  } catch (e) {
    if (e instanceof CheckoutError) return { error: e.message };
    throw e;
  }
}

export async function getOrder(id: string) {
  const [order] = await query<Order>(`select * from orders where id = $1`, [
    id,
  ]);
  return order;
}

export function canView(
  order: Order | undefined,
  key: string | undefined,
): order is Order {
  if (!order || !key || key.length !== order.access_key.length) return false;
  return timingSafeEqual(Buffer.from(key), Buffer.from(order.access_key));
}

export const orderUrl = (o: Pick<Order, "id" | "access_key">) =>
  `/order/${o.id}?k=${o.access_key}`;

export async function recentPendingCount(phone: string) {
  const [row] = await query<{ n: number }>(
    `select count(*)::int as n from orders where phone = $1 and status = 'pending_payment' and created_at > now() - interval '10 minutes'`,
    [phone],
  );
  return row.n;
}

// ---- Payments --------------------------------------------------------------

export async function startPayment(id: string, checkoutRequestId: string) {
  await query(
    `update orders set
       past_checkout_ids = case when checkout_request_id is null then past_checkout_ids else past_checkout_ids || jsonb_build_array(checkout_request_id) end,
       checkout_request_id = $2, payment_attempts = payment_attempts + 1, payment_error = null,
       status = 'pending_payment', checked_at = now(), payment_started_at = now() where id = $1`,
    [id, checkoutRequestId],
  );
  await query(
    `insert into payments (checkout_request_id, order_id, amount, phone) select $2, id, total, phone from orders where id = $1 on conflict do nothing`,
    [id, checkoutRequestId],
  );
}

/** The prompt never reached the phone. `detail` is the technical reason, kept for admin. */
export async function paymentStartFailed(
  id: string,
  error: string,
  detail: string,
) {
  await query(
    `update orders set payment_attempts = payment_attempts + 1, payment_error = $2, status = 'failed', payment_started_at = now() where id = $1`,
    [id, error],
  );
  await query(
    `insert into payments (checkout_request_id, order_id, amount, phone, status, reason)
     select $2, id, total, phone, 'failed', $3 from orders where id = $1`,
    [
      id,
      `nostk_${randomBytes(8).toString("hex")}`,
      `Prompt not sent: ${detail}`.slice(0, 500),
    ],
  );
}

// The current STK attempt or any earlier one on the order ($1 = CheckoutRequestID).
const matchesCheckout = `(checkout_request_id = $1 or past_checkout_ids @> jsonb_build_array($1::text))`;

const flagRefund = (q: Query, checkoutRequestId: string, reason: string) =>
  q(
    `update payments set refund_status = 'needed', refund_reason = $2 where checkout_request_id = $1 and refund_status is null`,
    [checkoutRequestId, reason],
  );

/**
 * Callback / query results. A success counts even if the order was marked failed, the customer has
 * since retried, or it expired: the money has landed. If the order can't take it (already paid,
 * cancelled, or its items sold out since it expired) the payment is flagged for a refund.
 * Repeats are harmless. Returns the order when this call is the one that marked it paid.
 */
export async function markPaid(
  checkoutRequestId: string,
  receipt: string | null,
  amount?: number,
) {
  const paid = await transaction(async (q) => {
    await q(
      `update payments set status = 'paid', receipt = coalesce($2, receipt), paid_amount = coalesce($3, paid_amount), reason = null, updated_at = now()
       where checkout_request_id = $1`,
      [checkoutRequestId, receipt, amount ?? null],
    );
    const [order] = await q<Order>(
      `select * from orders where ${matchesCheckout} for update`,
      [checkoutRequestId],
    );
    if (!order) return;

    if (order.paid_checkout_id === checkoutRequestId) {
      // Same payment confirmed twice (status query, then the callback): keep the receipt.
      if (receipt)
        await q(
          `update orders set mpesa_receipt = coalesce(mpesa_receipt, $2) where id = $1`,
          [order.id, receipt],
        );
      return;
    }
    if (!["pending_payment", "failed", "expired"].includes(order.status)) {
      console.error("M-Pesa payment needs refund", {
        order: order.id,
        status: order.status,
        checkoutRequestId,
        receipt,
      });
      await flagRefund(
        q,
        checkoutRequestId,
        order.paid_checkout_id
          ? "Order was already paid by another prompt."
          : `Order was already ${statusLabel[order.status].toLowerCase()}.`,
      );
      return;
    }
    const problem = await takeHold(q, order);
    if (problem) {
      console.error("M-Pesa payment needs refund (no stock)", {
        order: order.id,
        checkoutRequestId,
        problem,
      });
      await flagRefund(
        q,
        checkoutRequestId,
        `Paid after the order ${order.status === "expired" ? "expired" : "was placed"}, but: ${problem}`,
      );
      return;
    }
    const [updated] = await q<Order>(
      `update orders set status = 'paid', mpesa_receipt = coalesce($2, mpesa_receipt), paid_at = now(), payment_error = null, paid_checkout_id = $1
       where id = $3 returning *`,
      [checkoutRequestId, receipt, order.id],
    );
    return updated;
  });
  if (paid) await import("./notify").then((n) => n.orderPaid(paid));
  return paid;
}

/** A payment that landed with the wrong amount: recorded and flagged, the order isn't paid. */
export async function markUnderpaid(
  checkoutRequestId: string,
  receipt: string | null,
  amount: number,
  expected: number,
) {
  await query(
    `update payments set status = 'failed', receipt = $2, paid_amount = $3, reason = $4, updated_at = now() where checkout_request_id = $1`,
    [
      checkoutRequestId,
      receipt,
      amount,
      `Paid ${amount}, expected ${expected}`,
    ],
  );
  await flagRefund(
    query,
    checkoutRequestId,
    `Paid KES ${amount} instead of KES ${expected}.`,
  );
  await markFailed(
    checkoutRequestId,
    "Payment amount didn't match. Please contact us.",
  );
}

export async function markFailed(checkoutRequestId: string, reason: string) {
  await query(
    `update payments set status = 'failed', reason = coalesce(reason, $2), updated_at = now() where checkout_request_id = $1 and status = 'pending'`,
    [checkoutRequestId, reason],
  );
  // Only the current attempt: a failed earlier attempt mustn't fail a newer one in progress.
  await query(
    `update orders set status = 'failed', payment_error = $2 where checkout_request_id = $1 and status = 'pending_payment'`,
    [checkoutRequestId, reason],
  );
}

export async function touchChecked(id: string) {
  await query(`update orders set checked_at = now() where id = $1`, [id]);
}

export async function getByCheckoutId(checkoutRequestId: string) {
  const [order] = await query<Order>(
    `select * from orders where ${matchesCheckout}`,
    [checkoutRequestId],
  );
  return order;
}

// Awaiting payment, but nobody has asked Safaricom about it for a while: the callback was lost
// and the customer closed the order page.
export async function stalePendingOrders(limit = 10) {
  return query<Order>(
    `select * from orders where status = 'pending_payment' and checkout_request_id is not null
       and coalesce(checked_at, created_at) < now() - interval '2 minutes'
     order by created_at desc limit $1`,
    [limit],
  );
}

/** Unpaid orders whose last prompt is over HOLD_MINUTES old: mark them expired and free their stock. */
export async function expireUnpaid() {
  const expired = await query<Order>(
    `update orders set status = 'expired', payment_error = 'Not paid in time.'
     where status in ('pending_payment', 'failed') and coalesce(payment_started_at, created_at) < now() - make_interval(mins => $1)
     returning *`,
    [HOLD_MINUTES],
  );
  for (const o of expired) {
    await transaction((q) => releaseHold(q, o.id));
    await query(
      `update payments set status = 'failed', reason = 'No answer from the phone.', updated_at = now() where order_id = $1 and status = 'pending'`,
      [o.id],
    );
  }
  return expired;
}

// ---- Admin -----------------------------------------------------------------

export const orderSorts = {
  date: "created_at",
  total: "total",
  name: "lower(name)",
} as const;

type ListOptions = {
  status?: OrderStatus | OrderStatus[];
  q?: string;
  zone?: string;
  sinceDays?: number;
  sort?: keyof typeof orderSorts;
  dir?: "asc" | "desc";
  limit?: number;
};

export async function listOrders({
  status,
  q,
  zone,
  sinceDays,
  sort = "date",
  dir = "desc",
  limit = 200,
}: ListOptions = {}) {
  const where: string[] = [];
  const params: unknown[] = [];
  if (zone) {
    params.push(zone);
    where.push(`zone_id = $${params.length}`);
  }
  if (sinceDays) {
    params.push(sinceDays);
    where.push(
      `created_at >= now() - make_interval(days => $${params.length})`,
    );
  }
  if (status) {
    params.push([status].flat().join(","));
    where.push(`status = any(string_to_array($${params.length}, ','))`);
  }
  if (q) {
    params.push(
      `%${q.replace(/[\\%_]/g, "\\$&")}%`,
      /^[\d\s+]{3,}$/.test(q)
        ? q.replace(/\D/g, "").replace(/^(254|0)/, "")
        : null,
    );
    where.push(
      `(id ilike $${params.length - 1} or name ilike $${params.length - 1} or ($${params.length}::text is not null and phone like '%' || $${params.length} || '%'))`,
    );
  }
  params.push(limit);
  return query<Order>(
    `select * from orders ${where.length ? "where " + where.join(" and ") : ""} order by ${orderSorts[sort] ?? "created_at"} ${dir === "asc" ? "asc" : "desc"}, created_at desc limit $${params.length}`,
    params,
  );
}

export async function statusCounts() {
  const rows = await query<{ status: OrderStatus; n: number }>(
    `select status, count(*)::int as n from orders group by status`,
  );
  return Object.fromEntries(rows.map((r) => [r.status, r.n])) as Partial<
    Record<OrderStatus, number>
  >;
}

// Statuses whose order keeps its items off the shelf.
const holdsStock = (s: OrderStatus) => s !== "cancelled" && s !== "expired";

/**
 * Admin status change. Keeps stock in step: cancelling gives the items back, reopening a
 * cancelled order takes them again (refused if there isn't enough).
 */
export async function setStatus(
  id: string,
  status: OrderStatus,
): Promise<{ error?: string }> {
  const result = await transaction(async (q) => {
    const [current] = await q<Order>(
      `select * from orders where id = $1 for update`,
      [id],
    );
    if (!current || current.status === status) return {};
    if (holdsStock(status) && !current.stock_held) {
      const problem = await takeHold(q, current);
      if (problem)
        return { error: `${problem} Add stock to the product first.` };
    }
    if (!holdsStock(status)) await releaseHold(q, id);
    const [updated] = await q<Order>(
      `update orders set status = $2, paid_at = case when $2 = 'paid' then coalesce(paid_at, now()) else paid_at end where id = $1 returning *`,
      [id, status],
    );
    return { updated, from: current.status };
  });
  if ("updated" in result && result.updated)
    await import("./notify").then((n) =>
      n.statusChanged(result.updated!, result.from!),
    );
  return { error: "error" in result ? result.error : undefined };
}

// ---- Customers -------------------------------------------------------------

export function customerOrders(customerId: string) {
  return query<Order>(
    `select * from orders where customer_id = $1 order by created_at desc limit 100`,
    [customerId],
  );
}

/** Links earlier guest orders placed with this (now verified) email to the account. */
export async function claimOrders(customerId: string, email: string) {
  await query(
    `update orders set customer_id = $1 where customer_id is null and lower(email) = lower($2)`,
    [customerId, email],
  );
}

/** Has this customer bought the product (paid or further along)? */
export async function hasBought(customerId: string, slug: string) {
  const [row] = await query(
    `select 1 from orders where customer_id = $1 and status in ('paid', 'dispatched', 'delivered')
       and items @> jsonb_build_array(jsonb_build_object('slug', $2::text)) limit 1`,
    [customerId, slug],
  );
  return !!row;
}
