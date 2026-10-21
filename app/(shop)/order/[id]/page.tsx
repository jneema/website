import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  IoLocationOutline,
  IoLogoWhatsapp,
  IoTimeOutline,
} from "react-icons/io5";
import { PaymentStatus } from "@/components/PaymentStatus";
import { RememberOrder } from "@/components/RememberOrder";
import { Totals } from "@/components/Totals";
import { formatPrice, store } from "@/lib/data";
import { getZone } from "@/lib/delivery";
import { canView, getOrder } from "@/lib/orders";
import { displayPhone } from "@/lib/validation";

export const metadata: Metadata = {
  title: "Your order",
  robots: { index: false },
};

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ k?: string }>;
};

export default async function OrderPage({ params, searchParams }: Props) {
  const [{ id }, { k }] = await Promise.all([params, searchParams]);
  const order = await getOrder(id);
  if (!canView(order, k)) notFound();

  const zone = getZone(order.zone_id);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <div>
        <p className="text-sm text-neutral-500">
          Order{" "}
          <span className="font-mono font-semibold text-neutral-900">
            {order.id}
          </span>{" "}
          ·{" "}
          {new Date(order.created_at).toLocaleString("en-KE", {
            dateStyle: "medium",
            timeStyle: "short",
            timeZone: "Africa/Nairobi",
          })}
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
          Thanks, {order.name.split(" ")[0]}!
        </h1>
      </div>

      <RememberOrder
        id={order.id}
        accessKey={order.access_key}
        total={order.total}
        items={order.items.reduce((n, i) => n + i.qty, 0)}
        createdAt={new Date(order.created_at).toISOString()}
      />
      <PaymentStatus
        id={order.id}
        accessKey={order.access_key}
        phone={displayPhone(order.phone)}
        total={order.total}
        initial={{
          status: order.status,
          error: order.payment_error,
          receipt: order.mpesa_receipt,
        }}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <section className="rounded-2xl border border-neutral-200 bg-white p-5 text-sm">
          <h2 className="mb-3 font-semibold">Delivery</h2>
          <p className="flex gap-2">
            <IoLocationOutline
              className="mt-0.5 h-4 w-4 shrink-0 text-accent"
              aria-hidden
            />
            <span>
              {order.address}
              <br />
              <span className="text-neutral-500">
                {zone?.name ?? order.zone_id}
              </span>
            </span>
          </p>
          {zone && (
            <p className="mt-2 flex gap-2">
              <IoTimeOutline
                className="mt-0.5 h-4 w-4 shrink-0 text-accent"
                aria-hidden
              />{" "}
              {zone.eta} after payment
            </p>
          )}
          {order.notes && (
            <p className="mt-3 rounded-lg bg-neutral-50 p-3 text-neutral-600">
              {order.notes}
            </p>
          )}
        </section>

        <section className="rounded-2xl border border-neutral-200 bg-white p-5 text-sm">
          <h2 className="mb-3 font-semibold">Need help?</h2>
          <p className="text-neutral-600">
            Quote your order number{" "}
            <span className="font-mono font-semibold">{order.id}</span> and
            we&apos;ll sort it out.
          </p>
          <a
            href={`https://wa.me/${store.whatsapp}?text=${encodeURIComponent(`Hi, I have a question about order ${order.id}`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-flex items-center gap-2 rounded-xl bg-[#25D366] px-4 py-2 font-semibold text-white"
          >
            <IoLogoWhatsapp className="h-5 w-5" aria-hidden /> Chat on WhatsApp
          </a>
        </section>
      </div>

      <section className="rounded-2xl border border-neutral-200 bg-white p-5">
        <h2 className="mb-3 font-semibold">Items</h2>
        <ul className="mb-4 divide-y divide-neutral-100 text-sm">
          {order.items.map((i) => (
            <li
              key={i.slug + i.variant}
              className="flex justify-between gap-4 py-2.5"
            >
              <span>
                {i.name}{" "}
                {i.variant && (
                  <span className="text-neutral-500">· {i.variant}</span>
                )}{" "}
                <span className="text-neutral-500">× {i.qty}</span>
              </span>
              <span className="font-medium">
                {formatPrice(i.price * i.qty)}
              </span>
            </li>
          ))}
        </ul>
        <Totals
          subtotal={order.subtotal}
          delivery={order.delivery_fee}
          total={order.total}
        />
      </section>
    </div>
  );
}
