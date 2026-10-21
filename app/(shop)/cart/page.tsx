"use client";

import Link from "next/link";
import {
  IoAdd,
  IoBagHandleOutline,
  IoCarOutline,
  IoRemove,
  IoShieldCheckmarkOutline,
  IoTrashOutline,
} from "react-icons/io5";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { useCart } from "@/components/CartProvider";
import { RestoreCart } from "@/components/RestoreCart";
import { ProductImage } from "@/components/ProductImage";
import { Totals } from "@/components/Totals";
import { useCartTotals } from "@/components/useCartTotals";
import { ZonePicker } from "@/components/ZonePicker";
import { formatPrice } from "@/lib/data";

export default function CartPage() {
  const { setQty } = useCart();
  const { lines, subtotal, delivery, free, toFree, total } = useCartTotals();

  if (!lines.length) {
    return (
      <div className="flex flex-col items-center gap-4 py-16 text-center">
        <RestoreCart />
        <span className="grid h-20 w-20 place-items-center rounded-full bg-neutral-100 text-neutral-400">
          <IoBagHandleOutline className="h-10 w-10" aria-hidden />
        </span>
        <h1 className="text-2xl font-bold">Your cart is empty</h1>
        <p className="text-neutral-500">
          Looks like you haven&apos;t added anything yet.
        </p>
        <Link
          href="/category/all"
          className="mt-2 rounded-xl bg-accent px-6 py-3 font-semibold text-white hover:brightness-110"
        >
          Start shopping
        </Link>
      </div>
    );
  }

  return (
    <>
      <RestoreCart />
      <div className="flex flex-col gap-4">
        <Breadcrumbs items={[{ label: "Cart" }]} />
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Your cart
        </h1>
      </div>

      <div className="-mt-4 grid gap-6 sm:-mt-6 lg:grid-cols-[1fr_360px] lg:items-start">
        <div className="flex flex-col gap-3">
          {free !== null && (
            <div className="rounded-2xl border border-neutral-200 bg-white p-4 text-sm">
              <p className="flex items-center gap-2 font-medium">
                <IoCarOutline className="h-5 w-5 text-accent" aria-hidden />
                {toFree > 0 ? (
                  <>Add {formatPrice(toFree)} more for free delivery</>
                ) : (
                  "You've unlocked free delivery!"
                )}
              </p>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-neutral-100">
                <div
                  className="h-full rounded-full bg-accent transition-all"
                  style={{
                    width: `${Math.min(100, (subtotal / free) * 100)}%`,
                  }}
                />
              </div>
            </div>
          )}

          <ul className="divide-y divide-neutral-200 overflow-hidden rounded-2xl border border-neutral-200 bg-white">
            {lines.map(({ product, variant, qty }) => (
              <li key={product.slug + variant} className="flex gap-4 p-4">
                <Link
                  href={`/product/${product.slug}`}
                  className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-neutral-100 sm:h-24 sm:w-24"
                >
                  <ProductImage product={product} sizes="96px" size="sm" />
                </Link>
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <div className="flex justify-between gap-2">
                    <Link
                      href={`/product/${product.slug}`}
                      className="line-clamp-2 text-sm font-medium hover:text-accent sm:text-base"
                    >
                      {product.name}
                    </Link>
                    <button
                      onClick={() => setQty(product.slug, variant, 0)}
                      aria-label={`Remove ${product.name}`}
                      className="h-8 w-8 shrink-0 rounded-full text-neutral-400 transition hover:bg-red-50 hover:text-red-600"
                    >
                      <IoTrashOutline className="mx-auto h-4 w-4" aria-hidden />
                    </button>
                  </div>
                  {variant && (
                    <p className="text-xs text-neutral-500">{variant}</p>
                  )}
                  <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                    <div className="flex items-center rounded-lg border border-neutral-200">
                      <button
                        onClick={() => setQty(product.slug, variant, qty - 1)}
                        aria-label="Decrease quantity"
                        className="grid h-8 w-8 place-items-center hover:bg-neutral-50"
                      >
                        <IoRemove className="h-4 w-4" aria-hidden />
                      </button>
                      <span className="w-8 text-center text-sm font-medium">
                        {qty}
                      </span>
                      <button
                        onClick={() => setQty(product.slug, variant, qty + 1)}
                        disabled={qty >= product.stock}
                        aria-label="Increase quantity"
                        className="grid h-8 w-8 place-items-center hover:bg-neutral-50 disabled:opacity-30"
                      >
                        <IoAdd className="h-4 w-4" aria-hidden />
                      </button>
                    </div>
                    <p className="font-semibold">
                      {formatPrice(product.price * qty)}
                    </p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <aside className="flex flex-col gap-4 rounded-2xl border border-neutral-200 bg-white p-5 lg:sticky lg:top-40">
          <h2 className="font-semibold">Order summary</h2>
          <ZonePicker />
          <Totals subtotal={subtotal} delivery={delivery} total={total} />
          <Link
            href="/checkout"
            className="w-full rounded-xl bg-accent py-3.5 text-center font-semibold text-white transition hover:brightness-110"
          >
            Proceed to checkout
          </Link>
          <p className="flex items-center justify-center gap-1.5 text-xs text-neutral-500">
            <IoShieldCheckmarkOutline className="h-4 w-4" aria-hidden /> Secure
            checkout with M-Pesa
          </p>
        </aside>
      </div>
    </>
  );
}
