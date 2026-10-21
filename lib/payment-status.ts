// Client-safe M-Pesa payment (STK prompt) status metadata for admin.

import { tone } from "./badge";

export const paymentStatuses = ["pending", "paid", "failed"] as const;
export type PaymentStatus = (typeof paymentStatuses)[number];

export const paymentLabel: Record<PaymentStatus, string> = {
  pending: "Waiting for PIN",
  paid: "Paid",
  failed: "Failed",
};

export const paymentBadge: Record<PaymentStatus, string> = {
  pending: tone.amber,
  paid: tone.green,
  failed: tone.red,
};

export type RefundStatus = "needed" | "refunded";
