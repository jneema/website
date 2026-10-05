import { randomBytes, timingSafeEqual } from "node:crypto";
import { query } from "./db";

import type { OrderStatus } from "./order-status";

export { statuses, statusLabel, type OrderStatus } from "./order-status";

export type OrderItem = { slug: string; name: string; variant?: string; price: number; qty: number };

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
  delivery_fee: number;
  total: number;
  status: OrderStatus;
  checkout_request_id: string | null;
  past_checkout_ids: string[];
  paid_checkout_id: string | null;
  payment_attempts: number;
  payment_error: string | null;
  mpesa_receipt: string | null;
  paid_at: Date | null;
  checked_at: Date | null;
};

type NewOrder = Pick<Order, "name" | "phone" | "email" | "zone_id" | "address" | "notes" | "items" | "subtotal" | "delivery_fee" | "total">;

// Unambiguous characters for order numbers customers read out over the phone.
const ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const orderId = () => "SC" + Array.from(randomBytes(8), (b) => ALPHABET[b % ALPHABET.length]).join("");

export async function createOrder(o: NewOrder) {
  const [order] = await query<Order>(
    `insert into orders (id, access_key, name, phone, email, zone_id, address, notes, items, subtotal, delivery_fee, total)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9::text::jsonb, $10, $11, $12) returning *`,
    [orderId(), randomBytes(16).toString("hex"), o.name, o.phone, o.email, o.zone_id, o.address, o.notes, JSON.stringify(o.items), o.subtotal, o.delivery_fee, o.total],
  );
  return order;
}

export async function getOrder(id: string) {
  const [order] = await query<Order>(`select * from orders where id = $1`, [id]);
  return order;
}

export function canView(order: Order | undefined, key: string | undefined): order is Order {
  if (!order || !key || key.length !== order.access_key.length) return false;
  return timingSafeEqual(Buffer.from(key), Buffer.from(order.access_key));
}

export const orderUrl = (o: Pick<Order, "id" | "access_key">) => `/order/${o.id}?k=${o.access_key}`;

export async function recentPendingCount(phone: string) {
  const [row] = await query<{ n: number }>(
    `select count(*)::int as n from orders where phone = $1 and status = 'pending_payment' and created_at > now() - interval '10 minutes'`,
    [phone],
  );
  return row.n;
}

export async function startPayment(id: string, checkoutRequestId: string) {
  await query(
    `update orders set
       past_checkout_ids = case when checkout_request_id is null then past_checkout_ids else past_checkout_ids || jsonb_build_array(checkout_request_id) end,
       checkout_request_id = $2, payment_attempts = payment_attempts + 1, payment_error = null,
       status = 'pending_payment', checked_at = now() where id = $1`,
    [id, checkoutRequestId],
  );
}

export async function paymentStartFailed(id: string, error: string) {
  await query(`update orders set payment_attempts = payment_attempts + 1, payment_error = $2, status = 'failed' where id = $1`, [id, error]);
}

// Statuses where the items have left (or are about to leave) the shelf.
const holdsStock = (s: OrderStatus) => s === "paid" || s === "dispatched" || s === "delivered";

// Moves stock for an order's items: -1 takes them off the shelf, +1 puts them back.
async function moveStock(items: OrderItem[], direction: -1 | 1) {
  for (const i of items) {
    await query(`update products set stock = greatest(stock + $2, 0) where slug = $1`, [i.slug, direction * i.qty]);
  }
}

// The current STK attempt or any earlier one on the order ($1 = CheckoutRequestID).
const matchesCheckout = `(checkout_request_id = $1 or past_checkout_ids @> jsonb_build_array($1::text))`;

// Callback / query results. A success counts even if the order was already marked failed or
// the customer has since retried: the money has landed. Repeats are harmless.
export async function markPaid(checkoutRequestId: string, receipt: string | null) {
  const [order] = await query<Order>(
    `update orders set status = 'paid', mpesa_receipt = coalesce($2, mpesa_receipt), paid_at = now(), payment_error = null,
       paid_checkout_id = $1
     where ${matchesCheckout} and status in ('pending_payment', 'failed') returning *`,
    [checkoutRequestId, receipt],
  );
  if (order) return moveStock(order.items, -1);

  const existing = await getByCheckoutId(checkoutRequestId);
  if (!existing) return;
  if (existing.paid_checkout_id === checkoutRequestId) {
    // Same payment confirmed twice (status query, then the callback): keep the receipt.
    if (receipt) await query(`update orders set mpesa_receipt = coalesce(mpesa_receipt, $2) where id = $1`, [existing.id, receipt]);
    return;
  }
  // Money arrived for an order that's already paid by another attempt, or was cancelled. Needs a refund.
  console.error("M-Pesa payment needs manual refund", { order: existing.id, status: existing.status, checkoutRequestId, receipt });
}

export async function markFailed(checkoutRequestId: string, reason: string) {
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
  const [order] = await query<Order>(`select * from orders where ${matchesCheckout}`, [checkoutRequestId]);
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

export const orderSorts = { date: "created_at", total: "total", name: "lower(name)" } as const;

type ListOptions = {
  status?: OrderStatus | OrderStatus[];
  q?: string;
  zone?: string;
  sinceDays?: number;
  sort?: keyof typeof orderSorts;
  dir?: "asc" | "desc";
  limit?: number;
};

export async function listOrders({ status, q, zone, sinceDays, sort = "date", dir = "desc", limit = 200 }: ListOptions = {}) {
  const where: string[] = [];
  const params: unknown[] = [];
  if (zone) {
    params.push(zone);
    where.push(`zone_id = $${params.length}`);
  }
  if (sinceDays) {
    params.push(sinceDays);
    where.push(`created_at >= now() - make_interval(days => $${params.length})`);
  }
  if (status) {
    params.push([status].flat().join(","));
    where.push(`status = any(string_to_array($${params.length}, ','))`);
  }
  if (q) {
    params.push(`%${q.replace(/[\\%_]/g, "\\$&")}%`, /^[\d\s+]{3,}$/.test(q) ? q.replace(/\D/g, "").replace(/^(254|0)/, "") : null);
    where.push(`(id ilike $${params.length - 1} or name ilike $${params.length - 1} or ($${params.length}::text is not null and phone like '%' || $${params.length} || '%'))`);
  }
  params.push(limit);
  return query<Order>(
    `select * from orders ${where.length ? "where " + where.join(" and ") : ""} order by ${orderSorts[sort] ?? "created_at"} ${dir === "asc" ? "asc" : "desc"}, created_at desc limit $${params.length}`,
    params,
  );
}

export async function statusCounts() {
  const rows = await query<{ status: OrderStatus; n: number }>(`select status, count(*)::int as n from orders group by status`);
  return Object.fromEntries(rows.map((r) => [r.status, r.n])) as Partial<Record<OrderStatus, number>>;
}

// Admin status change. Keeps stock in step: marking an unpaid order paid takes
// stock, cancelling a paid one returns it.
export async function setStatus(id: string, status: OrderStatus) {
  const current = await getOrder(id);
  if (!current || current.status === status) return;
  const [updated] = await query<Order>(
    `update orders set status = $2, paid_at = case when $2 = 'paid' then coalesce(paid_at, now()) else paid_at end
     where id = $1 and status = $3 returning *`,
    [id, status, current.status],
  );
  if (!updated) return; // changed underneath us; leave stock alone
  if (holdsStock(status) && !holdsStock(current.status)) await moveStock(updated.items, -1);
  if (!holdsStock(status) && holdsStock(current.status)) await moveStock(updated.items, 1);
}
