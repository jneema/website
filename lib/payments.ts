import { stkQuery } from "./mpesa";
import { markFailed, markPaid, stalePendingOrders, touchChecked, type Order } from "./orders";

// How long an STK prompt can stay unanswered before we give up on it. Marking it failed
// is safe: a payment that lands later still marks the order paid.
const EXPIRES_MS = 15 * 60_000;

/**
 * Asks Safaricom about an order still awaiting payment, at most every 8 seconds per order.
 * Covers lost or late callbacks (and localhost, where callbacks can't reach us).
 */
export async function checkPayment(order: Order) {
  const { checkout_request_id: id } = order;
  const fresh = order.checked_at && Date.now() - new Date(order.checked_at).getTime() < 8000;
  if (order.status !== "pending_payment" || !id || fresh) return;

  await touchChecked(order.id);
  try {
    const result = await stkQuery(id);
    if (result.state === "paid") await markPaid(id, null);
    if (result.state === "failed") await markFailed(id, result.reason ?? "Payment failed.");
    if (result.state === "pending" && Date.now() - new Date(order.created_at).getTime() > EXPIRES_MS) {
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
