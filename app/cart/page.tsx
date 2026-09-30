"use client";

import Link from "next/link";
import { IoAdd, IoBagHandleOutline, IoCarOutline, IoRemove, IoShieldCheckmarkOutline, IoTrashOutline } from "react-icons/io5";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { useCart } from "@/components/CartProvider";
import { ProductImage } from "@/components/ProductImage";
import { formatPrice, getProduct, store } from "@/lib/data";

export default function CartPage() {
  const { items, setQty } = useCart();
  const lines = items.flatMap((i) => {
    const product = getProduct(i.slug);
    return product ? [{ ...i, product }] : [];
  });
  const subtotal = lines.reduce((sum, l) => sum + l.product.price * l.qty, 0);
  const delivery = subtotal >= store.freeDeliveryOver ? 0 : store.deliveryFee;
  const toFree = store.freeDeliveryOver - subtotal;

  if (!lines.length) {
    return (
      <div className="flex flex-col items-center gap-4 py-16 text-center">
        <span className="grid h-20 w-20 place-items-center rounded-full bg-neutral-100 text-neutral-400">
          <IoBagHandleOutline className="h-10 w-10" aria-hidden />
        </span>
        <h1 className="text-2xl font-bold">Your cart is empty</h1>
        <p className="text-neutral-500">Looks like you haven&apos;t added anything yet.</p>
        <Link href="/category/all" className="mt-2 rounded-xl bg-accent px-6 py-3 font-semibold text-white hover:brightness-110">
          Start shopping
        </Link>
      </div>
    );
  }

  return (
    <>
      <div className="flex flex-col gap-4">
        <Breadcrumbs items={[{ label: "Cart" }]} />
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Your cart</h1>
      </div>

      <div className="-mt-4 grid gap-6 sm:-mt-6 lg:grid-cols-[1fr_360px] lg:items-start">
        <div className="flex flex-col gap-3">
          <div className="rounded-2xl border border-neutral-200 bg-white p-4 text-sm">
            <p className="flex items-center gap-2 font-medium">
              <IoCarOutline className="h-5 w-5 text-accent" aria-hidden />
              {toFree > 0 ? <>Add {formatPrice(toFree)} more for free delivery</> : "You've unlocked free delivery!"}
            </p>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-neutral-100">
              <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${Math.min(100, (subtotal / store.freeDeliveryOver) * 100)}%` }} />
            </div>
          </div>

          <ul className="divide-y divide-neutral-200 overflow-hidden rounded-2xl border border-neutral-200 bg-white">
            {lines.map(({ product, variant, qty }) => (
              <li key={product.slug + variant} className="flex gap-4 p-4">
                <Link href={`/product/${product.slug}`} className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-neutral-100 sm:h-24 sm:w-24">
                  <ProductImage product={product} sizes="96px" size="sm" />
                </Link>
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <div className="flex justify-between gap-2">
                    <Link href={`/product/${product.slug}`} className="line-clamp-2 text-sm font-medium hover:text-accent sm:text-base">
                      {product.name}
                    </Link>
                    <button onClick={() => setQty(product.slug, variant, 0)} aria-label={`Remove ${product.name}`} className="h-8 w-8 shrink-0 rounded-full text-neutral-400 transition hover:bg-red-50 hover:text-red-600">
                      <IoTrashOutline className="mx-auto h-4 w-4" aria-hidden />
                    </button>
                  </div>
                  {variant && <p className="text-xs text-neutral-500">{variant}</p>}
                  <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                    <div className="flex items-center rounded-lg border border-neutral-200">
                      <button onClick={() => setQty(product.slug, variant, qty - 1)} aria-label="Decrease quantity" className="grid h-8 w-8 place-items-center hover:bg-neutral-50">
                        <IoRemove className="h-4 w-4" aria-hidden />
                      </button>
                      <span className="w-8 text-center text-sm font-medium">{qty}</span>
                      <button
                        onClick={() => setQty(product.slug, variant, qty + 1)}
                        disabled={qty >= product.stock}
                        aria-label="Increase quantity"
                        className="grid h-8 w-8 place-items-center hover:bg-neutral-50 disabled:opacity-30"
                      >
                        <IoAdd className="h-4 w-4" aria-hidden />
                      </button>
                    </div>
                    <p className="font-semibold">{formatPrice(product.price * qty)}</p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <aside className="flex flex-col gap-4 rounded-2xl border border-neutral-200 bg-white p-5 lg:sticky lg:top-40">
          <h2 className="font-semibold">Order summary</h2>
          <dl className="flex flex-col gap-2 text-sm">
            <div className="flex justify-between"><dt className="text-neutral-500">Subtotal</dt><dd>{formatPrice(subtotal)}</dd></div>
            <div className="flex justify-between"><dt className="text-neutral-500">Delivery</dt><dd>{delivery ? formatPrice(delivery) : <span className="font-medium text-emerald-600">Free</span>}</dd></div>
            <div className="mt-2 flex justify-between border-t border-neutral-200 pt-3 text-base font-bold"><dt>Total</dt><dd>{formatPrice(subtotal + delivery)}</dd></div>
          </dl>
          <button className="w-full rounded-xl bg-accent py-3.5 font-semibold text-white transition hover:brightness-110">
            Proceed to checkout
          </button>
          <p className="flex items-center justify-center gap-1.5 text-xs text-neutral-500">
            <IoShieldCheckmarkOutline className="h-4 w-4" aria-hidden /> Secure checkout · M-Pesa, card or cash
          </p>
        </aside>
      </div>
    </>
  );
}
