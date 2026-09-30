"use client";

import Link from "next/link";
import { IoCartOutline } from "react-icons/io5";
import { useCart } from "./CartProvider";

export function CartLink() {
  const { count } = useCart();
  return (
    <Link
      href="/cart"
      aria-label={`Cart, ${count} items`}
      className="relative flex items-center gap-2 rounded-full px-3 py-2 text-sm font-medium transition hover:bg-neutral-100"
    >
      <IoCartOutline className="h-6 w-6" aria-hidden />
      <span className="hidden sm:inline">Cart</span>
      {count > 0 && (
        <span className="absolute left-6 top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1 text-[11px] font-semibold text-white ring-2 ring-white">
          {count}
        </span>
      )}
    </Link>
  );
}
