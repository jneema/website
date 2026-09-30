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
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) returning *`,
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
    `update orders set checkout_request_id = $2, payment_attempts = payment_attempts + 1, payment_error = null,
       status = 'pending_payment', checked_at = now() where id = $1`,
    [id, checkoutRequestId],
  );
}

export async function paymentStartFailed(id: string, error: string) {
  await query(`update orders set payment_attempts = payment_attempts + 1, payment_error = $2, status = 'failed' where id = $1`, [id, error]);
}

// Callback / query results. Only a pending order can change, so repeats are harmless.
export async function markPaid(checkoutRequestId: string, receipt: string | null) {
  await query(
    `update orders set status = 'paid', mpesa_receipt = coalesce($2, mpesa_receipt), paid_at = now(), payment_error = null
     where checkout_request_id = $1 and status = 'pending_payment'`,
    [checkoutRequestId, receipt],
  );
}

export async function markFailed(checkoutRequestId: string, reason: string) {
  await query(
    `update orders set status = 'failed', payment_error = $2 where checkout_request_id = $1 and status = 'pending_payment'`,
    [checkoutRequestId, reason],
  );
}

export async function touchChecked(id: string) {
  await query(`update orders set checked_at = now() where id = $1`, [id]);
}

export async function getByCheckoutId(checkoutRequestId: string) {
  const [order] = await query<Order>(`select * from orders where checkout_request_id = $1`, [checkoutRequestId]);
  return order;
}

export async function listOrders(status?: OrderStatus) {
  return status
    ? query<Order>(`select * from orders where status = $1 order by created_at desc limit 200`, [status])
    : query<Order>(`select * from orders order by created_at desc limit 200`);
}

export async function setStatus(id: string, status: OrderStatus) {
  await query(`update orders set status = $2 where id = $1`, [id, status]);
}
