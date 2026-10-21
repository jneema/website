"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef } from "react";
import { useCart, type CartItem } from "./CartProvider";

// /cart?restore=<order>&k=<key>, from the abandoned-checkout email: puts that order's items back
// in the cart, then tidies the URL.
export function RestoreCart() {
  return (
    <Suspense>
      <Restore />
    </Suspense>
  );
}

function Restore() {
  const params = useSearchParams();
  const router = useRouter();
  const { merge } = useCart();
  const done = useRef(false);
  const id = params.get("restore");
  const key = params.get("k");

  useEffect(() => {
    if (!id || !key || done.current) return;
    done.current = true;
    fetch(
      `/api/orders/${encodeURIComponent(id)}?k=${encodeURIComponent(key)}`,
      { cache: "no-store" },
    )
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { items?: CartItem[] } | null) => {
        if (data?.items?.length) merge(data.items);
        router.replace("/cart");
      })
      .catch(() => router.replace("/cart"));
  }, [id, key, merge, router]);

  return null;
}
