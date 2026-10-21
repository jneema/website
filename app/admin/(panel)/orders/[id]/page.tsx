import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  IoArrowBack,
  IoCallOutline,
  IoCheckmarkCircle,
  IoEllipseOutline,
  IoLocationOutline,
  IoLogoWhatsapp,
  IoMailOutline,
} from "react-icons/io5";
import { formatPrice } from "@/lib/data";
import { getZone } from "@/lib/delivery";
import { statusBadge } from "@/lib/order-status";
import { getOrder, listOrders, statusLabel } from "@/lib/orders";
import { paymentBadge, paymentLabel } from "@/lib/payment-status";
import { orderPayments } from "@/lib/payments";
import { displayPhone } from "@/lib/validation";
import { OrderStatusForm } from "../../../_components/OrderStatusForm";
import { fmtDateTime } from "../../../_components/format";
import { Card } from "../../../_components/ui";
import { badge, tone } from "@/lib/badge";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: `Order ${(await params).id}` };
}

export default async function OrderPage({ params }: Props) {
  const order = await getOrder((await params).id);
  if (!order) notFound();
  const [orders, payments] = await Promise.all([
    listOrders({ q: order.phone.slice(3), limit: 50 }),
    orderPayments(order.id),
  ]);
  const history = orders.filter((o) => o.phone === order.phone);
  const zone = getZone(order.zone_id);

  const fulfilment = ["paid", "dispatched", "delivered"] as const;
  const reached = fulfilment.indexOf(
    order.status as (typeof fulfilment)[number],
  );

  return (
    <>
      <div className="flex flex-col gap-3">
        <Link
          href="/admin/orders"
          className="flex w-fit items-center gap-1.5 text-sm text-neutral-500 hover:text-neutral-900"
        >
          <IoArrowBack className="h-4 w-4" aria-hidden /> Orders
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-mono text-2xl font-bold">{order.id}</h1>
          <span className={`${badge} ${statusBadge[order.status]}`}>
            {statusLabel[order.status]}
          </span>
        </div>
        <p className="-mt-2 text-sm text-neutral-500">
          Placed {fmtDateTime(order.created_at)}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px] lg:items-start">
        <div className="flex flex-col gap-6">
          <Card title="Items" flush>
            <ul className="divide-y divide-neutral-100 text-sm">
              {order.items.map((i, n) => (
                <li
                  key={`${i.slug}-${i.variant}-${n}`}
                  className="flex items-center justify-between gap-4 px-5 py-3"
                >
                  <div>
                    <Link
                      href={`/admin/products/${i.slug}`}
                      className="font-medium hover:underline"
                    >
                      {i.name}
                    </Link>
                    {i.variant && (
                      <p className="text-xs text-neutral-500">{i.variant}</p>
                    )}
                  </div>
                  <p className="shrink-0 tabular-nums text-neutral-500">
                    {i.qty} × {formatPrice(i.price)}{" "}
                    <span className="ml-3 font-semibold text-neutral-900">
                      {formatPrice(i.qty * i.price)}
                    </span>
                  </p>
                </li>
              ))}
            </ul>
            <dl className="flex flex-col gap-1.5 border-t border-neutral-200 px-5 py-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-neutral-500">Subtotal</dt>
                <dd className="tabular-nums">{formatPrice(order.subtotal)}</dd>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between">
                  <dt className="text-neutral-500">
                    Coupon{" "}
                    <span className="font-mono">{order.coupon_code}</span>
                  </dt>
                  <dd className="tabular-nums text-emerald-700">
                    −{formatPrice(order.discount)}
                  </dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-neutral-500">
                  Delivery ({zone?.name ?? order.zone_id})
                </dt>
                <dd className="tabular-nums">
                  {order.delivery_fee
                    ? formatPrice(order.delivery_fee)
                    : "Free"}
                </dd>
              </div>
              <div className="flex justify-between text-base font-bold">
                <dt>Total</dt>
                <dd className="tabular-nums">{formatPrice(order.total)}</dd>
              </div>
            </dl>
          </Card>

          <Card title="Payment">
            <dl className="grid gap-4 text-sm sm:grid-cols-3">
              <div>
                <dt className="text-neutral-500">Method</dt>
                <dd className="font-medium">M-Pesa</dd>
              </div>
              <div>
                <dt className="text-neutral-500">Receipt</dt>
                <dd className="font-mono font-medium">
                  {order.mpesa_receipt ?? "—"}
                </dd>
              </div>
              <div>
                <dt className="text-neutral-500">Paid</dt>
                <dd className="font-medium">
                  {order.paid_at ? fmtDateTime(order.paid_at) : "Not yet"}
                </dd>
              </div>
            </dl>
            {order.payment_error &&
              (order.status === "failed" || order.status === "expired") && (
                <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
                  {order.payment_error} ({order.payment_attempts}{" "}
                  {order.payment_attempts === 1 ? "attempt" : "attempts"})
                </p>
              )}
            {payments.length > 0 && (
              <div className="mt-5 border-t border-neutral-100 pt-4">
                <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-neutral-500">
                  M-Pesa prompts
                </h3>
                <ol className="flex flex-col gap-3 text-sm">
                  {payments.map((p) => (
                    <li
                      key={p.checkout_request_id}
                      className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1"
                    >
                      <div className="min-w-0">
                        <p className="flex flex-wrap items-center gap-2">
                          <span
                            className={`${badge} ${paymentBadge[p.status]}`}
                          >
                            {paymentLabel[p.status]}
                          </span>
                          {p.refund_status === "needed" && (
                            <span className={`${badge} ${tone.red}`}>
                              Refund needed
                            </span>
                          )}
                          {p.refund_status === "refunded" && (
                            <span className={`${badge} ${tone.neutral}`}>
                              Refunded
                            </span>
                          )}
                          <span className="text-neutral-500">
                            {fmtDateTime(p.created_at)}
                          </span>
                        </p>
                        {(p.reason || p.refund_reason) && (
                          <p className="mt-1 text-xs text-neutral-500">
                            {p.refund_reason ?? p.reason}
                          </p>
                        )}
                      </div>
                      <p className="font-mono text-xs text-neutral-500">
                        {p.receipt ?? ""}
                      </p>
                    </li>
                  ))}
                </ol>
                <Link
                  href={`/admin/payments?q=${order.id}`}
                  className="mt-3 inline-block text-xs text-neutral-500 hover:text-neutral-900 hover:underline"
                >
                  Open in Payments
                </Link>
              </div>
            )}
          </Card>

          <Card title="Fulfilment">
            <ol className="flex flex-col gap-3 text-sm sm:flex-row sm:gap-0">
              {fulfilment.map((s, i) => (
                <li
                  key={s}
                  className={`flex flex-1 items-center gap-2 ${i <= reached ? "font-medium" : "text-neutral-400"}`}
                >
                  {i <= reached ? (
                    <IoCheckmarkCircle
                      className="h-5 w-5 text-emerald-600"
                      aria-hidden
                    />
                  ) : (
                    <IoEllipseOutline className="h-5 w-5" aria-hidden />
                  )}
                  {statusLabel[s]}
                  <span className="sr-only">
                    {i <= reached ? "(done)" : "(not yet)"}
                  </span>
                  {i < fulfilment.length - 1 && (
                    <span
                      className="mx-3 hidden h-px flex-1 bg-neutral-200 sm:block"
                      aria-hidden
                    />
                  )}
                </li>
              ))}
            </ol>
            <div className="mt-5 border-t border-neutral-100 pt-5">
              {/* Keyed so the picker resets to the saved status after a change. */}
              <OrderStatusForm
                key={order.status}
                order={{ id: order.id, name: order.name, status: order.status }}
              />
            </div>
            <p className="mt-2 text-xs text-neutral-500">
              Stock is held from checkout. It goes back if the order is
              cancelled, or expires unpaid after 30 minutes.
            </p>
          </Card>
        </div>

        <div className="flex flex-col gap-6">
          <Card title="Customer">
            <div className="flex flex-col gap-3 text-sm">
              <p className="font-semibold">{order.name}</p>
              {order.customer_id && (
                <p className="-mt-2 text-xs text-neutral-500">Has an account</p>
              )}
              <div className="flex flex-col gap-2">
                <a
                  href={`tel:+${order.phone}`}
                  className="flex items-center gap-2 hover:underline"
                >
                  <IoCallOutline
                    className="h-4 w-4 text-neutral-400"
                    aria-hidden
                  />{" "}
                  {displayPhone(order.phone)}
                </a>
                <a
                  href={`https://wa.me/${order.phone}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-emerald-700 hover:underline"
                >
                  <IoLogoWhatsapp className="h-4 w-4" aria-hidden /> Message on
                  WhatsApp
                </a>
                {order.email && (
                  <a
                    href={`mailto:${order.email}`}
                    className="flex items-center gap-2 break-all hover:underline"
                  >
                    <IoMailOutline
                      className="h-4 w-4 shrink-0 text-neutral-400"
                      aria-hidden
                    />{" "}
                    {order.email}
                  </a>
                )}
              </div>
              <Link
                href={`/admin/customers?q=${order.phone.slice(3)}`}
                className="text-xs text-neutral-500 hover:text-neutral-900 hover:underline"
              >
                {history.length} {history.length === 1 ? "order" : "orders"}{" "}
                from this number
              </Link>
            </div>
          </Card>

          <Card title="Delivery">
            <div className="flex flex-col gap-2 text-sm">
              <p className="flex gap-2">
                <IoLocationOutline
                  className="mt-0.5 h-4 w-4 shrink-0 text-neutral-400"
                  aria-hidden
                />
                <span>
                  {order.address}
                  <span className="block text-neutral-500">
                    {zone
                      ? `${zone.name}, ${zone.region} · ${zone.eta}`
                      : order.zone_id}
                  </span>
                </span>
              </p>
              {order.notes && (
                <p className="rounded-lg bg-amber-50 p-3 text-amber-900">
                  <span className="block text-xs font-semibold uppercase tracking-wide">
                    Customer note
                  </span>
                  {order.notes}
                </p>
              )}
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
