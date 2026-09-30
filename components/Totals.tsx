import { formatPrice } from "@/lib/data";

// Subtotal / delivery / total rows — shared by cart, checkout and order pages.
export function Totals({ subtotal, delivery, total }: { subtotal: number; delivery?: number; total: number }) {
  return (
    <dl className="flex flex-col gap-2 text-sm">
      <div className="flex justify-between">
        <dt className="text-neutral-500">Subtotal</dt>
        <dd>{formatPrice(subtotal)}</dd>
      </div>
      <div className="flex justify-between">
        <dt className="text-neutral-500">Delivery</dt>
        <dd>
          {delivery === undefined ? <span className="text-neutral-400">Select area</span>
            : delivery ? formatPrice(delivery) : <span className="font-medium text-emerald-600">Free</span>}
        </dd>
      </div>
      <div className="mt-2 flex justify-between border-t border-neutral-200 pt-3 text-base font-bold">
        <dt>Total</dt>
        <dd>{formatPrice(total)}</dd>
      </div>
    </dl>
  );
}
