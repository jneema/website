import { formatPrice, store } from "./data";
import { query } from "./db";
import { layout, sendQuietly, siteUrl } from "./email";
import { subscription, unsubscribeHeaders, unsubscribeUrl } from "./marketing";
import { orderUrl, type Order, type OrderStatus } from "./orders";

// Emails sent when an order changes: to the customer (if they gave an email) and,
// for new paid orders, to the shop (ADMIN_EMAIL).

const itemLines = (o: Order) =>
  o.items
    .map((i) => `${i.qty} × ${i.name}${i.variant ? ` (${i.variant})` : ""}`)
    .join("\n");

const summary = (o: Order) =>
  [
    itemLines(o),
    "",
    ...(o.discount
      ? [`Discount (${o.coupon_code}): −${formatPrice(o.discount)}`]
      : []),
    `Delivery: ${o.delivery_fee ? formatPrice(o.delivery_fee) : "Free"}`,
    `Total: ${formatPrice(o.total)}`,
  ].join("\n");

export async function orderPaid(o: Order) {
  const first = o.name.split(" ")[0];
  if (o.email) {
    await sendQuietly({
      to: o.email,
      subject: `Order ${o.id} confirmed`,
      ...layout({
        heading: `Thanks, ${first}! Your order is confirmed.`,
        body: `We've received your M-Pesa payment${o.mpesa_receipt ? ` (receipt ${o.mpesa_receipt})` : ""} and are getting your order ready.\n\n${summary(o)}\n\nDelivering to: ${o.address}`,
        button: { label: "Track your order", url: siteUrl(orderUrl(o)) },
      }),
    });
  }
  if (process.env.ADMIN_EMAIL) {
    await sendQuietly({
      to: process.env.ADMIN_EMAIL,
      subject: `New order ${o.id} · ${formatPrice(o.total)}`,
      ...layout({
        heading: `New paid order from ${o.name}`,
        body: `${summary(o)}\n\nPhone: 0${o.phone.slice(3)}\nAddress: ${o.address}${o.notes ? `\nNote: ${o.notes}` : ""}`,
        button: {
          label: "Open in admin",
          url: siteUrl(`/admin/orders/${o.id}`),
        },
      }),
    });
  }
}

export async function statusChanged(o: Order, from: OrderStatus) {
  if (!o.email || from === o.status) return;
  const url = siteUrl(orderUrl(o));
  if (o.status === "dispatched") {
    await sendQuietly({
      to: o.email,
      subject: `Order ${o.id} is on its way`,
      ...layout({
        heading: "Your order is out for delivery",
        body: `Our rider is on the way to ${o.address}. Keep your phone ${`0${o.phone.slice(3)}`} close in case they call.\n\n${itemLines(o)}`,
        button: { label: "View order", url },
      }),
    });
  }
  if (o.status === "delivered") {
    const first = o.items[0];
    await sendQuietly({
      to: o.email,
      subject: `Order ${o.id} delivered`,
      ...layout({
        heading: "Delivered. Enjoy!",
        body: `Your order ${o.id} has been delivered. How did we do? A quick review helps other shoppers.`,
        button: first
          ? {
              label: `Review ${first.name}`,
              url: siteUrl(`/product/${first.slug}#reviews`),
            }
          : { label: "View order", url },
      }),
    });
  }
}

/**
 * "You left something behind" for checkouts that expired unpaid, sent once per order to customers
 * who opted in to emails, unless they've since paid for another order.
 */
export async function sendCheckoutReminders() {
  const due = await query<Order>(
    `update orders o set reminder_sent_at = now()
     where o.status = 'expired' and o.marketing_opt_in and o.email is not null and o.reminder_sent_at is null
       and o.created_at > now() - interval '2 days'
       and not exists (select 1 from orders p where p.phone = o.phone and p.created_at > o.created_at and p.status in ('paid', 'dispatched', 'delivered'))
     returning o.*`,
  );
  for (const o of due) {
    const sub = await subscription(o.email!);
    if (!sub) continue; // unsubscribed since
    await sendQuietly({
      to: o.email!,
      subject: "You left something in your cart",
      ...layout({
        heading: `Still thinking it over, ${o.name.split(" ")[0]}?`,
        body: `Your order ${o.id} wasn't paid, so we've released the items. They're still in stock for now:\n\n${itemLines(o)}\n\nPick up where you left off: one tap puts them back in your cart.`,
        button: {
          label: "Back to my cart",
          url: siteUrl(`/cart?restore=${o.id}&k=${o.access_key}`),
        },
        footer: {
          text: `Unsubscribe from ${store.name} emails`,
          url: unsubscribeUrl(sub.token),
        },
      }),
      headers: unsubscribeHeaders(sub.token),
    });
  }
  return due.length;
}
