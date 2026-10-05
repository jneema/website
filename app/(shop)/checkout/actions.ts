"use server";

import type { CartItem } from "@/components/CartProvider";
import { getProduct } from "@/lib/catalog";
import { deliveryFee, getZone } from "@/lib/delivery";
import { stkPush } from "@/lib/mpesa";
import { normalizePhone, rules } from "@/lib/validation";
import {
  canView,
  createOrder,
  getOrder,
  orderUrl,
  paymentStartFailed,
  recentPendingCount,
  startPayment,
  type Order,
  type OrderItem,
} from "@/lib/orders";

export type CheckoutState = {
  error?: string;
  fields?: Partial<Record<"name" | "phone" | "email" | "address" | "zone", string>>;
  values?: Record<string, string>;
  orderUrl?: string;
};

const MAX_ATTEMPTS = 5;

export async function placeOrder(_: CheckoutState, form: FormData): Promise<CheckoutState> {
  const v = (k: string) => String(form.get(k) ?? "").trim();
  const values = { name: v("name"), phone: v("phone"), email: v("email"), address: v("address"), notes: v("notes") };
  const fields: CheckoutState["fields"] = {};

  for (const k of ["name", "phone", "email", "address"] as const) {
    const msg = rules[k](values[k]);
    if (msg) fields[k] = msg;
  }
  const phone = normalizePhone(values.phone);
  const zone = getZone(v("zone"));
  if (!zone) fields.zone = "Choose your delivery area.";

  if (Object.keys(fields).length || !phone || !zone) return { fields, values };

  // Rebuild the order from the catalogue — never trust prices from the browser.
  let cart: CartItem[];
  try {
    cart = JSON.parse(v("items"));
  } catch {
    return { error: "Your cart could not be read. Please refresh and try again.", values };
  }
  const items: OrderItem[] = [];
  for (const i of Array.isArray(cart) ? cart : []) {
    const p = await getProduct(String(i.slug));
    const qty = Math.floor(Number(i.qty));
    if (!p || p.stock === 0) return { error: `${p?.name ?? "An item"} is no longer available. Please update your cart.`, values };
    if (p.variants && !p.variants.includes(String(i.variant))) return { error: `Choose an option for ${p.name}.`, values };
    if (!(qty >= 1 && qty <= p.stock)) return { error: `Only ${p.stock} of ${p.name} left. Please update your cart.`, values };
    items.push({ slug: p.slug, name: p.name, variant: p.variants ? String(i.variant) : undefined, price: p.price, qty });
  }
  if (!items.length) return { error: "Your cart is empty.", values };

  if ((await recentPendingCount(phone)) >= 3) {
    return { error: "You have several unpaid orders. Complete one of them or wait a few minutes.", values };
  }

  const subtotal = items.reduce((sum, i) => sum + i.price * i.qty, 0);
  const fee = deliveryFee(zone, subtotal);
  const order = await createOrder({
    name: values.name,
    phone,
    email: values.email || null,
    zone_id: zone.id,
    address: values.address,
    notes: values.notes.slice(0, 500) || null,
    items,
    subtotal,
    delivery_fee: fee,
    total: subtotal + fee,
  });

  await requestPayment(order);
  return { orderUrl: orderUrl(order) };
}

export async function retryPayment(id: string, key: string): Promise<{ error?: string }> {
  const order = await getOrder(id);
  if (!canView(order, key)) return { error: "Order not found." };
  if (order.status !== "failed" && order.status !== "pending_payment") return {};
  if (order.payment_attempts >= MAX_ATTEMPTS) {
    return { error: "Too many payment attempts. Please contact us on WhatsApp to complete this order." };
  }
  await requestPayment(order);
  return {};
}

async function requestPayment(order: Order) {
  try {
    const { checkoutRequestId } = await stkPush({ phone: order.phone, amount: order.total, reference: order.id });
    await startPayment(order.id, checkoutRequestId);
  } catch (e) {
    console.error("STK push failed", order.id, e);
    await paymentStartFailed(order.id, "We couldn't send the M-Pesa prompt. Please try again.");
  }
}
