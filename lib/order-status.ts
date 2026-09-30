// Client-safe order status metadata, shared by admin and "My orders".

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
  pending_payment: "bg-amber-100 text-amber-800",
  paid: "bg-emerald-100 text-emerald-800",
  failed: "bg-red-100 text-red-700",
  dispatched: "bg-blue-100 text-blue-800",
  delivered: "bg-neutral-200 text-neutral-700",
  cancelled: "bg-neutral-100 text-neutral-500 line-through",
};
