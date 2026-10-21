"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  IoAdd,
  IoArrowForward,
  IoCartOutline,
  IoCheckmarkCircle,
  IoRemove,
  IoTrashOutline,
} from "react-icons/io5";
import { useCart } from "./CartProvider";
import { formatPrice, type Product } from "@/lib/data";

// "Add to cart", which becomes a quantity control once the chosen option is in
// the cart, so the button always shows what's in there (on the product page,
// with a "Go to cart" button beside it). `side` sits next to it, e.g. the
// save-for-later button. On phones, the product page also gets a floating cart
// button (above the WhatsApp one) once the main button has scrolled away.
export function AddToCart({
  product,
  large,
  side,
}: {
  product: Product;
  large?: boolean;
  side?: React.ReactNode;
}) {
  const { items, add, setQty } = useCart();
  const [variant, setVariant] = useState(product.variants?.[0]);
  const line = items.find(
    (i) => i.slug === product.slug && i.variant === variant,
  );
  const height = large ? "h-12" : "h-9 text-xs sm:text-sm";

  // Whether the main button has scrolled up out of view (product page only).
  const rowRef = useRef<HTMLDivElement>(null);
  const [scrolledPast, setScrolledPast] = useState(false);
  const [toast, setToast] = useState(false);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => {
    const el = rowRef.current;
    if (!large || !el) return;
    const observer = new IntersectionObserver(([e]) =>
      setScrolledPast(!e.isIntersecting && e.boundingClientRect.top < 0),
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      clearTimeout(toastTimer.current);
    };
  }, [large]);

  const row = (main: React.ReactNode) => (
    <div ref={rowRef} className="flex gap-2">
      <div className="min-w-0 flex-1">{main}</div>
      {side}
    </div>
  );

  if (product.stock === 0) {
    return row(
      <button
        disabled
        className={`w-full cursor-not-allowed rounded-lg bg-neutral-100 font-medium text-neutral-400 ${height}`}
      >
        Out of stock
      </button>,
    );
  }

  const fab =
    "relative grid h-14 w-14 place-items-center rounded-full bg-accent text-white shadow-lg transition hover:scale-105 active:scale-95";

  const step =
    "grid aspect-square h-full shrink-0 place-items-center rounded-md transition disabled:opacity-30 disabled:hover:bg-transparent";

  // White quantity control, like the cart page's. At 1, minus becomes a bin.
  const stepper = (qty: number) => (
    <div
      role="group"
      aria-label={`${product.name} in your cart`}
      className={`flex items-center justify-between gap-1 rounded-lg border border-neutral-300 bg-white p-1 ${large ? "h-12 w-32 shrink-0" : "h-9 w-full"}`}
    >
      <button
        type="button"
        onClick={() => setQty(product.slug, variant, qty - 1)}
        aria-label={qty === 1 ? "Remove from cart" : "Decrease quantity"}
        className={`${step} ${qty === 1 ? "text-neutral-500 hover:bg-red-50 hover:text-red-600" : "text-neutral-700 hover:bg-neutral-100"}`}
      >
        {qty === 1 ? (
          <IoTrashOutline className="h-4 w-4" aria-hidden />
        ) : (
          <IoRemove className="h-4 w-4" aria-hidden />
        )}
      </button>
      <span aria-live="polite" className="min-w-0 truncate text-center">
        <span
          key={qty}
          className={`inline-block animate-bump font-semibold tabular-nums ${large ? "text-base" : "text-sm"}`}
        >
          {qty}
        </span>
        <span
          className={`text-xs text-neutral-500 ${large ? "sr-only" : "max-sm:sr-only"}`}
        >
          {" "}
          in cart
        </span>
      </span>
      <button
        type="button"
        onClick={() => setQty(product.slug, variant, qty + 1)}
        disabled={qty >= product.stock}
        aria-label="Increase quantity"
        className={`${step} text-neutral-700 hover:bg-neutral-100`}
      >
        <IoAdd className="h-4 w-4" aria-hidden />
      </button>
    </div>
  );

  return (
    <div className={`flex flex-col ${large ? "gap-4" : "gap-2"}`}>
      {product.variants &&
        (large ? (
          <fieldset>
            <legend className="mb-2 text-sm font-medium">Option</legend>
            <div className="flex flex-wrap gap-2">
              {product.variants.map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setVariant(v)}
                  aria-pressed={variant === v}
                  className={`rounded-lg border px-4 py-2 text-sm transition ${
                    variant === v
                      ? "border-accent bg-accent/5 font-medium text-accent"
                      : "border-neutral-300 hover:border-neutral-500"
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>
          </fieldset>
        ) : (
          <select
            value={variant}
            onChange={(e) => setVariant(e.target.value)}
            aria-label="Choose option"
            className="w-full rounded-lg border border-neutral-200 bg-white px-2 py-1.5 text-xs outline-none focus:border-accent sm:text-sm"
          >
            {product.variants.map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        ))}

      {row(
        !line ? (
          <button
            type="button"
            onClick={() => add(product.slug, variant)}
            className={`flex w-full items-center justify-center gap-2 rounded-lg bg-accent font-semibold text-white transition hover:brightness-110 active:scale-[0.98] ${height}`}
          >
            <IoCartOutline className="h-4 w-4" aria-hidden />
            Add to cart
          </button>
        ) : large ? (
          // Product page: once it's in the cart, the main button moves on to the cart.
          <div className="flex gap-2">
            {stepper(line.qty)}
            <Link
              href="/cart"
              className="flex h-12 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-lg bg-accent px-3 font-semibold text-white transition hover:brightness-110"
            >
              <span className="truncate">Go to cart</span>
              <IoArrowForward className="h-4 w-4 shrink-0" aria-hidden />
            </Link>
          </div>
        ) : (
          stepper(line.qty)
        ),
      )}

      {large && scrolledPast && (
        <div className="fixed bottom-38 right-4 z-20 animate-pop-in md:hidden">
          {toast && (
            <span role="status" className="absolute right-16 top-1/2 -translate-y-1/2 whitespace-nowrap rounded-full bg-neutral-900 px-3 py-1.5 text-xs font-medium text-white shadow-lg">
              Added to cart
            </span>
          )}
          {line ? (
            <Link
              href="/cart"
              aria-label={`Go to cart (${line.qty} of ${product.name})`}
              className={fab}
            >
              <IoCartOutline className="h-7 w-7" aria-hidden />
              <span
                key={line.qty}
                className="absolute -right-1 -top-1 grid h-6 min-w-6 animate-bump place-items-center rounded-full bg-white px-1 text-xs font-bold tabular-nums text-accent shadow ring-2 ring-accent"
              >
                {line.qty}
              </span>
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => {
                add(product.slug, variant);
                setToast(true);
                clearTimeout(toastTimer.current);
                toastTimer.current = setTimeout(() => setToast(false), 1800);
              }}
              aria-label={`Add ${product.name} to cart`}
              className={fab}
            >
              <IoCartOutline className="h-7 w-7" aria-hidden />
              <span className="absolute -right-1 -top-1 grid h-6 w-6 place-items-center rounded-full bg-white text-accent shadow ring-2 ring-accent">
                <IoAdd className="h-4 w-4" aria-hidden />
              </span>
            </button>
          )}
        </div>
      )}

      {large && line && (
        <p className="-mt-1 flex items-center gap-1.5 text-sm text-neutral-500">
          <IoCheckmarkCircle
            className="h-4 w-4 shrink-0 text-emerald-600"
            aria-hidden
          />
          In your cart ·{" "}
          <span className="tabular-nums">
            {formatPrice(product.price * line.qty)}
          </span>
        </p>
      )}
    </div>
  );
}
