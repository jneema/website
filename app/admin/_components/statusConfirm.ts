import { statusLabel, type OrderStatus } from "@/lib/order-status";
import type { ConfirmCopy } from "./Dialog";

// Orders hold their items from checkout until they're cancelled or expire unpaid.
const holdsStock = (s: OrderStatus) => s !== "cancelled" && s !== "expired";
const isPaid = (s: OrderStatus) =>
  s === "paid" || s === "dispatched" || s === "delivered";

/** Confirmation copy for moving an order from one status to another. */
export function statusConfirm(
  order: { id: string; name: string; status: OrderStatus },
  to: OrderStatus,
): ConfirmCopy {
  const stockNote =
    holdsStock(to) && !holdsStock(order.status)
      ? " Its items will be taken out of stock."
      : !holdsStock(to) && holdsStock(order.status)
        ? " Its items will go back into stock."
        : "";

  switch (to) {
    case "dispatched":
      return {
        kind: "dispatch",
        title: `Dispatch order ${order.id}?`,
        description: `Marks it out for delivery to ${order.name}.${stockNote}`,
        confirmLabel: "Mark out for delivery",
      };
    case "delivered":
      return {
        kind: "deliver",
        title: `Mark order ${order.id} as delivered?`,
        description: `Only do this once ${order.name} has received the items.${stockNote}`,
        confirmLabel: "Mark delivered",
      };
    case "cancelled":
      return {
        kind: "cancel",
        title: `Cancel order ${order.id}?`,
        description: `${isPaid(order.status) ? "The customer has already paid, so refund them on M-Pesa separately." : "The order will be closed."}${stockNote}`,
        confirmLabel: "Cancel order",
        dismissLabel: "Keep order",
      };
    case "paid":
      return {
        kind: "change",
        title: `Mark order ${order.id} as paid?`,
        description: `Only do this if you've received the money another way.${stockNote}`,
        confirmLabel: "Mark paid",
      };
    default:
      return {
        kind: "change",
        title: `Change order ${order.id} to “${statusLabel[to]}”?`,
        description: `It's currently “${statusLabel[order.status]}”.${stockNote}`,
        confirmLabel: "Change status",
      };
  }
}
