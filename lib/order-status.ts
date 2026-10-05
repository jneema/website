// Client-safe order status metadata, shared by admin and "My orders".

import { tone } from "./badge";

export const statuses = ["pending_payment", "paid", "failed", "dispatched", "delivered", "cancelled"] as const;
export type OrderStatus = (typeof statuses)[number];

export const statusLabel: Record<OrderStatus, string> = {
  pending_payment: "Awaiting payment",
  paid: "Paid",
  failed: "Payment failed",
  dispatched: "Out for delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export const statusBadge: Record<OrderStatus, string> = {
  pending_payment: tone.amber,
  paid: tone.green,
  failed: tone.red,
  dispatched: tone.blue,
  delivered: tone.neutral,
  cancelled: `${tone.neutral} line-through`,
};
