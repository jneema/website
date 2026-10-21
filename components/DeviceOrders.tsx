"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  IoChevronForward,
  IoCloseOutline,
  IoBagCheckOutline,
  IoSearchOutline,
} from "react-icons/io5";
import { PageHeader } from "@/components/PageHeader";
import { formatPrice } from "@/lib/data";
import { forgetOrder, useSavedOrders } from "@/lib/my-orders";
import { statusBadge, statusLabel, type OrderStatus } from "@/lib/order-status";
import { badge } from "@/lib/badge";

// Orders remembered in this browser, for shoppers without an account.
export function DeviceOrders() {
  const orders = useSavedOrders();
  const [status, setStatus] = useState<Record<string, OrderStatus | "missing">>(
    {},
  );
  const asked = useRef(new Set<string>());

  // Look up each order's current status once.
  useEffect(() => {
    orders?.forEach(async (o) => {
      if (asked.current.has(o.id)) return;
      asked.current.add(o.id);
      const res = await fetch(`/api/orders/${o.id}?k=${o.key}`, {
        cache: "no-store",
      }).catch(() => null);
      const s = res?.ok
        ? ((await res.json()).status as OrderStatus)
        : res?.status === 404
          ? "missing"
          : undefined;
      if (s) setStatus((prev) => ({ ...prev, [o.id]: s }));
    });
  }, [orders]);

  const remove = (id: string) => forgetOrder(id);

  const visible = orders?.filter((o) => status[o.id] !== "missing");

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <PageHeader title="My orders" crumbs={[{ label: "My orders" }]}>
        <Link
          href="/track"
          className="flex items-center gap-1.5 text-sm font-medium text-accent hover:underline"
        >
          <IoSearchOutline className="h-4 w-4" aria-hidden /> Find another order
        </Link>
      </PageHeader>

      {orders === undefined ? (
        <div className="flex flex-col gap-3" aria-busy>
          {[0, 1].map((i) => (
            <div
              key={i}
              className="h-24 animate-pulse rounded-2xl bg-neutral-200/60"
            />
          ))}
        </div>
      ) : !visible?.length ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-neutral-300 bg-white px-6 py-14 text-center">
          <IoBagCheckOutline
            className="h-10 w-10 text-neutral-300"
            aria-hidden
          />
          <p className="font-semibold">No orders on this device yet</p>
          <p className="max-w-sm text-sm text-neutral-500">
            Orders you place here show up automatically. Ordered on another
            phone? Find it with your order number, or{" "}
            <Link
              href="/account/login?next=/orders"
              className="font-medium text-accent hover:underline"
            >
              sign in
            </Link>{" "}
            to see every order.
          </p>
          <div className="mt-2 flex flex-wrap justify-center gap-3">
            <Link
              href="/category/all"
              className="rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white"
            >
              Start shopping
            </Link>
            <Link
              href="/track"
              className="rounded-xl border border-neutral-300 bg-white px-5 py-2.5 text-sm font-semibold"
            >
              Track an order
            </Link>
          </div>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {visible.map((o) => {
            const s = status[o.id] as OrderStatus | undefined;
            return (
              <li
                key={o.id}
                className="group relative rounded-2xl border border-neutral-200 bg-white transition hover:border-neutral-300 hover:shadow-md"
              >
                <Link
                  href={`/order/${o.id}?k=${o.key}`}
                  className="flex items-center gap-4 p-4 pr-12 sm:p-5 sm:pr-14"
                >
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-neutral-100 text-neutral-500">
                    <IoBagCheckOutline className="h-5 w-5" aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-semibold">{o.id}</span>
                      {s ? (
                        <span className={`${badge} ${statusBadge[s]}`}>
                          {statusLabel[s]}
                        </span>
                      ) : (
                        <span className="h-5 w-20 animate-pulse rounded-full bg-neutral-100" />
                      )}
                    </div>
                    <p className="mt-0.5 text-sm text-neutral-500">
                      {new Date(o.createdAt).toLocaleDateString("en-KE", {
                        dateStyle: "medium",
                      })}{" "}
                      · {o.items} item{o.items === 1 ? "" : "s"} ·{" "}
                      <span className="font-medium text-neutral-900">
                        {formatPrice(o.total)}
                      </span>
                    </p>
                    {s === "failed" && (
                      <p className="mt-1 text-xs font-medium text-red-600">
                        Payment didn&apos;t go through — tap to retry
                      </p>
                    )}
                  </div>
                  <IoChevronForward
                    className="h-5 w-5 shrink-0 text-neutral-300 transition group-hover:text-neutral-500"
                    aria-hidden
                  />
                </Link>
                <button
                  onClick={() => remove(o.id)}
                  aria-label={`Remove ${o.id} from this device`}
                  title="Remove from this device"
                  className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full text-neutral-300 hover:bg-neutral-100 hover:text-neutral-600"
                >
                  <IoCloseOutline className="h-4 w-4" aria-hidden />
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <p className="text-center text-xs text-neutral-400">
        Orders are saved on this device only.{" "}
        <Link href="/account/login?next=/orders" className="underline">
          Sign in
        </Link>{" "}
        to keep them with your account.
      </p>
    </div>
  );
}
