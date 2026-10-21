"use client";

import { createContext, useContext, useMemo } from "react";
import { readLocal, useLocal, writeLocal } from "@/lib/local-store";

export type CartItem = { slug: string; variant?: string; qty: number };

type Cart = {
  items: CartItem[];
  count: number;
  add: (slug: string, variant?: string) => void;
  setQty: (slug: string, variant: string | undefined, qty: number) => void;
  /** Adds items (e.g. from an unpaid order), keeping what's already in the cart. */
  merge: (add: CartItem[]) => void;
  zoneId?: string;
  setZone: (id: string) => void;
  clear: () => void;
};

const CartContext = createContext<Cart | null>(null);
const KEY = "cart";
const ZONE_KEY = "delivery-zone";

function parseItems(raw: string | null | undefined): CartItem[] {
  try {
    const list = JSON.parse(raw ?? "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

// The cart lives in localStorage, so it survives reloads and stays in step across tabs.
export function CartProvider({ children }: { children: React.ReactNode }) {
  const raw = useLocal(KEY);
  const items = useMemo(() => parseItems(raw), [raw]);
  const zoneId = useLocal(ZONE_KEY) ?? undefined;

  const setZone = (id: string) => writeLocal(ZONE_KEY, id);
  const save = (next: CartItem[]) => writeLocal(KEY, JSON.stringify(next));

  const same = (i: CartItem, slug: string, variant?: string) =>
    i.slug === slug && i.variant === variant;

  const setQty: Cart["setQty"] = (slug, variant, qty) =>
    save(
      qty <= 0
        ? items.filter((i) => !same(i, slug, variant))
        : items.map((i) => (same(i, slug, variant) ? { ...i, qty } : i)),
    );

  const add: Cart["add"] = (slug, variant) => {
    const existing = items.find((i) => same(i, slug, variant));
    if (existing) setQty(slug, variant, existing.qty + 1);
    else save([...items, { slug, variant, qty: 1 }]);
  };

  const merge: Cart["merge"] = (add) => {
    // Read storage directly: this runs after a fetch, when `items` may be stale.
    const next = parseItems(readLocal(KEY));
    for (const a of add) {
      const existing = next.find((i) => same(i, a.slug, a.variant));
      if (existing) existing.qty = Math.max(existing.qty, a.qty);
      else next.push({ slug: a.slug, variant: a.variant, qty: a.qty });
    }
    save(next);
  };

  const clear = () => save([]);

  const count = items.reduce((n, i) => n + i.qty, 0);

  return (
    <CartContext.Provider
      value={{ items, count, add, setQty, merge, zoneId, setZone, clear }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const cart = useContext(CartContext);
  if (!cart) throw new Error("useCart must be used inside <CartProvider>");
  return cart;
}
