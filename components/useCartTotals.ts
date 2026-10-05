"use client";

import { useCart } from "./CartProvider";
import { useCatalog } from "./CatalogProvider";
import { store } from "@/lib/data";
import { deliveryFee, freeThreshold, getZone } from "@/lib/delivery";

// Display totals for cart + checkout. The server recalculates everything on order.
export function useCartTotals() {
  const { items, zoneId } = useCart();
  const catalog = useCatalog();
  const lines = items.flatMap((i) => {
    const product = catalog.find((p) => p.slug === i.slug);
    return product ? [{ ...i, product }] : [];
  });
  const subtotal = lines.reduce((sum, l) => sum + l.product.price * l.qty, 0);
  const zone = getZone(zoneId);
  const delivery = zone ? deliveryFee(zone, subtotal) : undefined;
  const free = zone ? freeThreshold(zone) : store.freeDeliveryOver;

  return {
    lines,
    subtotal,
    zone,
    delivery,
    free,
    toFree: free === null ? 0 : free - subtotal,
    total: subtotal + (delivery ?? 0),
  };
}
