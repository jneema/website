"use client";

import { useState, useTransition } from "react";
import { statuses, statusLabel, type OrderStatus } from "@/lib/order-status";
import { updateStatus } from "../actions";
import { ConfirmDialog } from "./Dialog";
import { statusConfirm } from "./statusConfirm";
import { buttonClass, inputClass } from "./ui";

// Status picker on the order page. Every change is confirmed first.
export function OrderStatusForm({ order }: { order: { id: string; name: string; status: OrderStatus } }) {
  const [to, setTo] = useState(order.status);
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();

  const confirm = () =>
    start(async () => {
      const form = new FormData();
      form.set("id", order.id);
      form.set("status", to);
      await updateStatus(form);
      setOpen(false);
    });

  return (
    <div className="flex gap-2">
      <label htmlFor="status" className="sr-only">Order status</label>
      <select id="status" value={to} onChange={(e) => setTo(e.target.value as OrderStatus)} className={inputClass}>
        {statuses.map((s) => <option key={s} value={s}>{statusLabel[s]}</option>)}
      </select>
      <button type="button" disabled={to === order.status} onClick={() => setOpen(true)} aria-haspopup="dialog" className={buttonClass.primary}>
        Update
      </button>
      <ConfirmDialog {...statusConfirm(order, to)} open={open} pending={pending} onClose={() => setOpen(false)} onConfirm={confirm} />
    </div>
  );
}
