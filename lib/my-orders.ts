// Orders opened on this device (no accounts). Stored in the browser only;
// other devices find orders via /track.

import { useMemo } from "react";
import { readLocal, useLocal, writeLocal } from "./local-store";

export type SavedOrder = {
  id: string;
  key: string;
  total: number;
  items: number;
  createdAt: string;
};

const KEY = "my-orders";
const MAX = 30;

/** Bad or missing data reads as an empty list. */
function parseOrders(raw: string | null | undefined): SavedOrder[] {
  try {
    const list = JSON.parse(raw ?? "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export const loadOrders = () => parseOrders(readLocal(KEY));

/** Saved orders, kept in sync with storage. Undefined until the page has hydrated. */
export function useSavedOrders() {
  const raw = useLocal(KEY);
  return useMemo(() => (raw === undefined ? undefined : parseOrders(raw)), [raw]);
}

export function rememberOrder(order: SavedOrder) {
  const rest = loadOrders().filter((o) => o.id !== order.id);
  const list = [order, ...rest]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, MAX);
  writeLocal(KEY, JSON.stringify(list));
}

export function forgetOrder(id: string) {
  writeLocal(KEY, JSON.stringify(loadOrders().filter((o) => o.id !== id)));
}
