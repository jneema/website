"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";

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

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [zoneId, setZoneId] = useState<string>();
  // Latest items for callbacks that finish later (e.g. merge after a fetch).
  const latest = useRef(items);
  useEffect(() => {
    latest.current = items;
  }, [items]);

  useEffect(() => {
    try {
      setItems(JSON.parse(localStorage.getItem(KEY) ?? "[]"));
      setZoneId(localStorage.getItem(ZONE_KEY) ?? undefined);
    } catch {}
  }, []);

  const setZone = (id: string) => {
    setZoneId(id);
    try {
      localStorage.setItem(ZONE_KEY, id);
    } catch {}
  };

  const save = (next: CartItem[]) => {
    latest.current = next;
    setItems(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {}
  };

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
    const next = latest.current.map((i) => ({ ...i }));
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
