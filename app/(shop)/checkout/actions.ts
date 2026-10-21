"use server";

import { after } from "next/server";
import type { CartItem } from "@/components/CartProvider";
import { getProduct } from "@/lib/catalog";
import { applyCoupon, describeCoupon } from "@/lib/coupons";
import { getCustomer } from "@/lib/customers";
import { deliveryFee, getZone } from "@/lib/delivery";
import { subscribe } from "@/lib/marketing";
import { stkPush } from "@/lib/mpesa";
import { maintenance } from "@/lib/payments";
import { clientIp, rateLimits, waitText } from "@/lib/rate-limit";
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
  fields?: Partial<
    Record<"name" | "phone" | "email" | "address" | "zone" | "coupon", string>
  >;
  values?: Record<string, string>;
  orderUrl?: string;
};

const MAX_ATTEMPTS = 5;

export async function placeOrder(
  _: CheckoutState,
  form: FormData,
): Promise<CheckoutState> {
  const v = (k: string) => String(form.get(k) ?? "").trim();
  const values = {
    name: v("name"),
    phone: v("phone"),
    email: v("email"),
    address: v("address"),
    notes: v("notes"),
    coupon: v("coupon"),
    marketing: v("marketing"),
  };
  const fields: CheckoutState["fields"] = {};

  for (const k of ["name", "phone", "email", "address"] as const) {
    const msg = rules[k](values[k]);
    if (msg) fields[k] = msg;
  }
  const phone = normalizePhone(values.phone);
  const zone = getZone(v("zone"));
  if (!zone) fields.zone = "Choose your delivery area.";
  const marketing = form.get("marketing") === "on";
  if (marketing && !values.email)
    fields.email = "Add your email to get offers, or untick the box below.";

  if (Object.keys(fields).length || !phone || !zone) return { fields, values };

  // Each order sends an M-Pesa prompt to the given phone, so cap how often anyone can do that.
  const limit = await rateLimits([
    [`checkout:ip:${await clientIp()}`, 10, 600],
    [`checkout:phone:${phone}`, 5, 600],
  ]);
  if (!limit.ok)
    return {
      error: `Too many orders in a short time. Please try again in ${waitText(limit.retryAfter)}.`,
      values,
    };

  // Rebuild the order from the catalogue — never trust prices from the browser.
  let cart: CartItem[];
  try {
    cart = JSON.parse(v("items"));
  } catch {
    return {
      error: "Your cart could not be read. Please refresh and try again.",
      values,
    };
  }
  const items: OrderItem[] = [];
  for (const i of Array.isArray(cart) ? cart.slice(0, 50) : []) {
    const p = await getProduct(String(i.slug));
    const qty = Math.floor(Number(i.qty));
    if (!p || p.stock === 0)
      return {
        error: `${p?.name ?? "An item"} is no longer available. Please update your cart.`,
        values,
      };
    if (p.variants && !p.variants.includes(String(i.variant)))
      return { error: `Choose an option for ${p.name}.`, values };
    if (!(qty >= 1 && qty <= p.stock))
      return {
        error: `Only ${p.stock} of ${p.name} left. Please update your cart.`,
        values,
      };
    items.push({
      slug: p.slug,
      name: p.name,
      variant: p.variants ? String(i.variant) : undefined,
      price: p.price,
      qty,
    });
  }
  if (!items.length) return { error: "Your cart is empty.", values };

  if ((await recentPendingCount(phone)) >= 3) {
    return {
      error:
        "You have several unpaid orders. Complete one of them or wait a few minutes.",
      values,
    };
  }

  const subtotal = items.reduce((sum, i) => sum + i.price * i.qty, 0);
  let discount = 0;
  let couponCode: string | null = null;
  if (values.coupon) {
    const c = await applyCoupon(values.coupon, subtotal, phone);
    if (c.error) return { fields: { coupon: c.error }, values };
    discount = c.discount!;
    couponCode = c.coupon!.code;
  }
  const fee = deliveryFee(zone, subtotal);
  const customer = await getCustomer();
  const result = await createOrder({
    name: values.name,
    phone,
    email: values.email || null,
    zone_id: zone.id,
    address: values.address,
    notes: values.notes.slice(0, 500) || null,
    items,
    subtotal,
    discount,
    coupon_code: couponCode,
    delivery_fee: fee,
    total: subtotal - discount + fee,
    customer_id: customer?.id ?? null,
    marketing_opt_in: marketing,
  });
  if (!result.order) return { error: result.error, values };
  const { order } = result;

  if (marketing && order.email)
    await subscribe(order.email, order.name, "checkout");
  await requestPayment(order);
  // Free stock held by abandoned orders and send reminders, after the response.
  after(() =>
    maintenance().catch((e) => console.error("Maintenance failed", e)),
  );
  return { orderUrl: orderUrl(order) };
}

/** Live check for the coupon box. The order is re-checked on submit. */
export async function checkCoupon(
  code: string,
  subtotal: number,
): Promise<{
  error?: string;
  code?: string;
  discount?: number;
  label?: string;
}> {
  if (!code.trim()) return { error: "Enter a code." };
  // Stops anyone guessing codes by brute force.
  const limit = await rateLimits([[`coupon:ip:${await clientIp()}`, 20, 600]]);
  if (!limit.ok)
    return {
      error: `Too many tries. Please wait ${waitText(limit.retryAfter)}.`,
    };
  const c = await applyCoupon(code, Math.max(0, Math.floor(subtotal)));
  if (c.error) return { error: c.error };
  return {
    code: c.coupon!.code,
    discount: c.discount,
    label: describeCoupon(c.coupon!),
  };
}

export async function retryPayment(
  id: string,
  key: string,
): Promise<{ error?: string }> {
  const order = await getOrder(id);
  if (!canView(order, key)) return { error: "Order not found." };
  if (order.status === "expired")
    return {
      error: "This order expired before it was paid. Please place it again.",
    };
  if (order.status !== "failed" && order.status !== "pending_payment")
    return {};
  if (order.payment_attempts >= MAX_ATTEMPTS) {
    return {
      error:
        "Too many payment attempts. Please contact us on WhatsApp to complete this order.",
    };
  }
  const limit = await rateLimits([[`retry:ip:${await clientIp()}`, 15, 600]]);
  if (!limit.ok)
    return {
      error: `Too many attempts. Please try again in ${waitText(limit.retryAfter)}.`,
    };
  await requestPayment(order);
  return {};
}

async function requestPayment(order: Order) {
  try {
    const { checkoutRequestId } = await stkPush({
      phone: order.phone,
      amount: order.total,
      reference: order.id,
    });
    await startPayment(order.id, checkoutRequestId);
  } catch (e) {
    console.error("STK push failed", order.id, e);
    await paymentStartFailed(
      order.id,
      "We couldn't send the M-Pesa prompt. Please try again.",
      e instanceof Error ? e.message : String(e),
    );
  }
}
