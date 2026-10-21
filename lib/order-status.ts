// Client-safe order status metadata, shared by admin and "My orders".

import { tone } from "./badge";

export const statuses = [
  "pending_payment",
  "paid",
  "failed",
  "dispatched",
  "delivered",
  "cancelled",
  "expired",
] as const;
export type OrderStatus = (typeof statuses)[number];

export const statusLabel: Record<OrderStatus, string> = {
  pending_payment: "Awaiting payment",
  paid: "Paid",
  failed: "Payment failed",
  dispatched: "Out for delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
  expired: "Expired unpaid",
};

export const statusBadge: Record<OrderStatus, string> = {
  pending_payment: tone.amber,
  paid: tone.green,
  failed: tone.red,
  dispatched: tone.blue,
  delivered: tone.neutral,
  cancelled: `${tone.neutral} line-through`,
  expired: tone.neutral,
};

/** Nothing left to do: shown greyed out in admin lists. */
export const isFinished = (s: OrderStatus) =>
  s === "delivered" || s === "cancelled" || s === "expired";

/** Statuses that can still be paid for by the customer. */
export const isUnpaid = (s: OrderStatus) =>
  s === "pending_payment" || s === "failed";
