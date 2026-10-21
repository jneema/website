"use client";

import { useState } from "react";
import { IoCartOutline, IoCheckmark } from "react-icons/io5";
import { useCart } from "./CartProvider";
import type { Product } from "@/lib/data";

export function AddToCart({
  product,
  large,
}: {
  product: Product;
  large?: boolean;
}) {
  const { add } = useCart();
  const [variant, setVariant] = useState(product.variants?.[0]);
  const [added, setAdded] = useState(false);

  if (product.stock === 0) {
    return (
      <button
        disabled
        className={`w-full cursor-not-allowed rounded-lg bg-neutral-100 font-medium text-neutral-400 ${large ? "py-3.5" : "py-2 text-sm"}`}
      >
        Out of stock
      </button>
    );
  }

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
      <button
        onClick={() => {
          add(product.slug, variant);
          setAdded(true);
          setTimeout(() => setAdded(false), 1500);
        }}
        className={`flex w-full items-center justify-center gap-2 rounded-lg font-semibold text-white transition active:scale-[0.98] ${
          added ? "bg-emerald-600" : "bg-accent hover:brightness-110"
        } ${large ? "py-3.5" : "py-2 text-xs sm:text-sm"}`}
      >
        {added ? (
          <IoCheckmark className="h-4 w-4" aria-hidden />
        ) : (
          <IoCartOutline className="h-4 w-4" aria-hidden />
        )}
        {added ? "Added" : "Add to cart"}
      </button>
    </div>
  );
}
