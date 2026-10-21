// Orders opened on this device (no accounts). Stored in the browser only;
// other devices find orders via /track.

export type SavedOrder = {
  id: string;
  key: string;
  total: number;
  items: number;
  createdAt: string;
};

const KEY = "my-orders";
const MAX = 30;

export function loadOrders(): SavedOrder[] {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function rememberOrder(order: SavedOrder) {
  try {
    const rest = loadOrders().filter((o) => o.id !== order.id);
    const list = [order, ...rest]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, MAX);
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {}
}

export function forgetOrder(id: string) {
  try {
    localStorage.setItem(
      KEY,
      JSON.stringify(loadOrders().filter((o) => o.id !== id)),
    );
  } catch {}
}
