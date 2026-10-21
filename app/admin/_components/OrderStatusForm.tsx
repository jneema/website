"use client";

import { useState, useTransition } from "react";
import { statuses, statusLabel, type OrderStatus } from "@/lib/order-status";
import { updateStatus } from "../actions";
import { ConfirmDialog } from "./Dialog";
import { statusConfirm } from "./statusConfirm";
import { buttonClass, inputClass } from "./ui";

// Status picker on the order page. Every change is confirmed first.
export function OrderStatusForm({
  order,
}: {
  order: { id: string; name: string; status: OrderStatus };
}) {
  const [to, setTo] = useState(order.status);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();

  const confirm = () =>
    start(async () => {
      const form = new FormData();
      form.set("id", order.id);
      form.set("status", to);
      // Refused when reopening an order whose items have sold out since.
      setError((await updateStatus(form)).error);
      setOpen(false);
    });

  return (
    <div className="flex flex-col gap-2">
      {error && (
        <p
          role="alert"
          className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <label htmlFor="status" className="sr-only">
          Order status
        </label>
        <select
          id="status"
          value={to}
          onChange={(e) => setTo(e.target.value as OrderStatus)}
          className={inputClass}
        >
          {statuses.map((s) => (
            <option key={s} value={s}>
              {statusLabel[s]}
            </option>
          ))}
        </select>
        <button
          type="button"
          disabled={to === order.status}
          onClick={() => setOpen(true)}
          aria-haspopup="dialog"
          className={buttonClass.primary}
        >
          Update
        </button>
        <ConfirmDialog
          {...statusConfirm(order, to)}
          open={open}
          pending={pending}
          onClose={() => setOpen(false)}
          onConfirm={confirm}
        />
      </div>
    </div>
  );
}
