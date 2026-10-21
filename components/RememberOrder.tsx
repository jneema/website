"use client";

import { useEffect } from "react";
import { rememberOrder, type SavedOrder } from "@/lib/my-orders";

// Adds the order being viewed to "My orders" on this device.
// (`key` is reserved by React, so the access key comes in as `accessKey`.)
export function RememberOrder({
  accessKey,
  ...order
}: Omit<SavedOrder, "key"> & { accessKey: string }) {
  useEffect(() => rememberOrder({ ...order, key: accessKey }), [order.id]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
