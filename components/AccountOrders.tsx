import Link from "next/link";
import { IoBagCheckOutline, IoChevronForward } from "react-icons/io5";
import { badge } from "@/lib/badge";
import { formatPrice } from "@/lib/data";
import { statusBadge, statusLabel } from "@/lib/order-status";
import { orderUrl, type Order } from "@/lib/orders";

// A signed-in customer's orders, newest first.
export function AccountOrders({ orders }: { orders: Order[] }) {
  if (!orders.length) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-neutral-300 bg-white px-6 py-12 text-center">
        <IoBagCheckOutline className="h-10 w-10 text-neutral-300" aria-hidden />
        <p className="font-semibold">No orders yet</p>
        <p className="max-w-sm text-sm text-neutral-500">
          Orders you place while signed in, or with this email, show up here.
        </p>
        <Link
          href="/category/all"
          className="mt-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white"
        >
          Start shopping
        </Link>
      </div>
    );
  }
  return (
    <ul className="flex flex-col gap-3">
      {orders.map((o) => {
        const items = o.items.reduce((n, i) => n + i.qty, 0);
        return (
          <li key={o.id}>
            <Link
              href={orderUrl(o)}
              className="group flex items-center gap-4 rounded-2xl border border-neutral-200 bg-white p-4 transition hover:border-neutral-300 hover:shadow-md sm:p-5"
            >
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-neutral-100 text-neutral-500">
                <IoBagCheckOutline className="h-5 w-5" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono font-semibold">{o.id}</span>
                  <span className={`${badge} ${statusBadge[o.status]}`}>
                    {statusLabel[o.status]}
                  </span>
                </div>
                <p className="mt-0.5 truncate text-sm text-neutral-500">
                  {new Date(o.created_at).toLocaleDateString("en-KE", {
                    dateStyle: "medium",
                    timeZone: "Africa/Nairobi",
                  })}{" "}
                  · {items} item{items === 1 ? "" : "s"} ·{" "}
                  <span className="font-medium text-neutral-900">
                    {formatPrice(o.total)}
                  </span>
                </p>
                {o.status === "failed" && (
                  <p className="mt-1 text-xs font-medium text-red-600">
                    Payment didn&apos;t go through. Tap to retry
                  </p>
                )}
              </div>
              <IoChevronForward
                className="h-5 w-5 shrink-0 text-neutral-300 transition group-hover:text-neutral-500"
                aria-hidden
              />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
