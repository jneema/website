import { query } from "./db";
import { stkQuery } from "./mpesa";
import { sendCheckoutReminders } from "./notify";
import {
  expireUnpaid,
  markFailed,
  markPaid,
  stalePendingOrders,
  touchChecked,
  type Order,
} from "./orders";
import type { PaymentStatus, RefundStatus } from "./payment-status";

// How long an STK prompt can stay unanswered before we give up on it. Marking it failed
// is safe: a payment that lands later still marks the order paid.
const EXPIRES_MS = 15 * 60_000;

/**
 * Asks Safaricom about an order still awaiting payment, at most every 8 seconds per order.
 * Covers lost or late callbacks (and localhost, where callbacks can't reach us).
 */
export async function checkPayment(order: Order) {
  const { checkout_request_id: id } = order;
  const fresh =
    order.checked_at &&
    Date.now() - new Date(order.checked_at).getTime() < 8000;
  if (order.status !== "pending_payment" || !id || fresh) return;

  await touchChecked(order.id);
  try {
    const result = await stkQuery(id);
    if (result.state === "paid") await markPaid(id, null);
    if (result.state === "failed")
      await markFailed(id, result.reason ?? "Payment failed.");
    if (
      result.state === "pending" &&
      Date.now() -
        new Date(order.payment_started_at ?? order.created_at).getTime() >
        EXPIRES_MS
    ) {
      await markFailed(id, "The M-Pesa prompt expired. Please try again.");
    }
  } catch (e) {
    console.error("STK query failed", order.id, e);
  }
}

/** Settles orders whose callback never came and whose customer stopped watching. */
export async function reconcileStalePayments() {
  const orders = await stalePendingOrders();
  await Promise.all(orders.map(checkPayment));
}

/**
 * Background upkeep: settle lost callbacks, expire unpaid orders (freeing their stock) and
 * send abandoned-checkout emails. Runs from the cron route and after admin and checkout requests.
 */
export async function maintenance() {
  await reconcileStalePayments();
  const expired = await expireUnpaid();
  const reminders = await sendCheckoutReminders();
  return { expired: expired.length, reminders };
}

// ---- Admin -----------------------------------------------------------------

export type Payment = {
  checkout_request_id: string;
  order_id: string;
  amount: number;
  phone: string;
  status: PaymentStatus;
  reason: string | null;
  receipt: string | null;
  paid_amount: number | null;
  refund_status: RefundStatus | null;
  refund_reason: string | null;
  created_at: Date;
  updated_at: Date;
  customer: string | null;
};

const SINCE = `created_at >= now() - make_interval(days => $1)`;

export async function paymentSummary(days: number) {
  const [row] = await query<{
    attempts: number;
    paid: number;
    failed: number;
    pending: number;
    collected: number;
    refunds: number;
    refund_amount: number;
  }>(
    `select count(*)::int as attempts,
            count(*) filter (where status = 'paid')::int as paid,
            count(*) filter (where status = 'failed')::int as failed,
            count(*) filter (where status = 'pending')::int as pending,
            coalesce(sum(coalesce(paid_amount, amount)) filter (where status = 'paid' and refund_status is null), 0)::int as collected,
            (select count(*)::int from payments where refund_status = 'needed') as refunds,
            (select coalesce(sum(coalesce(paid_amount, amount)), 0)::int from payments where refund_status = 'needed') as refund_amount
     from payments where ${SINCE}`,
    [days],
  );
  return row;
}

/** Prompts per day by outcome, oldest first, with empty days filled in. */
export async function dailyPayments(days: number) {
  return query<{ day: string; paid: number; failed: number; pending: number }>(
    `select to_char(d, 'YYYY-MM-DD') as day,
            count(p.*) filter (where p.status = 'paid')::int as paid,
            count(p.*) filter (where p.status = 'failed')::int as failed,
            count(p.*) filter (where p.status = 'pending')::int as pending
     from generate_series((now() at time zone 'Africa/Nairobi')::date - ($1::int - 1), (now() at time zone 'Africa/Nairobi')::date, interval '1 day') d
     left join payments p on (p.created_at at time zone 'Africa/Nairobi')::date = d::date
     group by d order by d`,
    [days],
  );
}

export async function failureReasons(days: number) {
  return query<{ reason: string; n: number }>(
    `select coalesce(reason, 'Unknown') as reason, count(*)::int as n from payments
     where status = 'failed' and ${SINCE} group by 1 order by n desc limit 6`,
    [days],
  );
}

export async function listPayments({
  status,
  refund,
  q,
  days,
  limit = 200,
}: {
  status?: PaymentStatus;
  refund?: RefundStatus;
  q?: string;
  days?: number;
  limit?: number;
}) {
  const where: string[] = [];
  const params: unknown[] = [];
  if (days) {
    params.push(days);
    where.push(
      `p.created_at >= now() - make_interval(days => $${params.length})`,
    );
  }
  if (status) {
    params.push(status);
    where.push(`p.status = $${params.length}`);
  }
  if (refund) {
    params.push(refund);
    where.push(`p.refund_status = $${params.length}`);
  }
  if (q) {
    params.push(
      `%${q.replace(/[\\%_]/g, "\\$&")}%`,
      /^[\d\s+]{3,}$/.test(q)
        ? q.replace(/\D/g, "").replace(/^(254|0)/, "")
        : null,
    );
    const [text, phone] = [`$${params.length - 1}`, `$${params.length}`];
    where.push(
      `(p.order_id ilike ${text} or p.receipt ilike ${text} or o.name ilike ${text} or (${phone}::text is not null and p.phone like '%' || ${phone} || '%'))`,
    );
  }
  params.push(limit);
  return query<Payment>(
    `select p.*, o.name as customer from payments p left join orders o on o.id = p.order_id
     ${where.length ? "where " + where.join(" and ") : ""} order by p.created_at desc limit $${params.length}`,
    params,
  );
}

export const orderPayments = (orderId: string) =>
  query<Payment>(
    `select p.*, null as customer from payments p where order_id = $1 order by created_at`,
    [orderId],
  );

export async function refundsNeeded() {
  const [row] = await query<{ n: number }>(
    `select count(*)::int as n from payments where refund_status = 'needed'`,
  );
  return row.n;
}

export async function markRefunded(checkoutRequestId: string) {
  await query(
    `update payments set refund_status = 'refunded', updated_at = now() where checkout_request_id = $1 and refund_status = 'needed'`,
    [checkoutRequestId],
  );
}
