"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect } from "react";
import { IoBagHandleOutline, IoLockClosedOutline, IoPhonePortraitOutline } from "react-icons/io5";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { useCart } from "@/components/CartProvider";
import { Field } from "@/components/Field";
import { ProductImage } from "@/components/ProductImage";
import { ValidatedForm } from "@/components/ValidatedForm";
import { Totals } from "@/components/Totals";
import { useCartTotals } from "@/components/useCartTotals";
import { ZonePicker } from "@/components/ZonePicker";
import { formatPrice } from "@/lib/data";
import { limits } from "@/lib/validation";
import { placeOrder, type CheckoutState } from "./actions";

export default function CheckoutPage() {
  const router = useRouter();
  const { items, zoneId, clear } = useCart();
  const { lines, subtotal, delivery, total } = useCartTotals();
  const [state, action, pending] = useActionState<CheckoutState, FormData>(placeOrder, {});

  useEffect(() => {
    if (state.orderUrl) {
      clear();
      router.replace(state.orderUrl);
    }
  }, [state.orderUrl]); // eslint-disable-line react-hooks/exhaustive-deps

  if (state.orderUrl) return <p className="py-16 text-center text-neutral-500">Opening your order…</p>;

  if (!lines.length) {
    return (
      <div className="flex flex-col items-center gap-4 py-16 text-center">
        <IoBagHandleOutline className="h-12 w-12 text-neutral-300" aria-hidden />
        <h1 className="text-2xl font-bold">Your cart is empty</h1>
        <Link href="/category/all" className="rounded-xl bg-accent px-6 py-3 font-semibold text-white">Start shopping</Link>
      </div>
    );
  }

  const f = state.fields ?? {};
  const val = state.values ?? {};

  return (
    <>
      <div className="flex flex-col gap-4">
        <Breadcrumbs items={[{ label: "Cart", href: "/cart" }, { label: "Checkout" }]} />
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Checkout</h1>
      </div>

      <ValidatedForm action={action} className="-mt-4 grid gap-6 sm:-mt-6 lg:grid-cols-[1fr_380px] lg:items-start">
        <input type="hidden" name="items" value={JSON.stringify(items)} />
        <input type="hidden" name="zone" value={zoneId ?? ""} />

        <div className="flex flex-col gap-6">
          <Section step={1} title="Your details">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full name" name="name" rule="name" autoComplete="name" maxLength={limits.name} defaultValue={val.name} error={f.name} required />
              <Field
                label="M-Pesa phone number"
                name="phone"
                rule="phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="0712 345 678"
                defaultValue={val.phone}
                error={f.phone}
                hint="We'll send the payment prompt here"
                required
              />
              <Field label="Email (optional)" name="email" rule="email" type="email" autoComplete="email" maxLength={limits.email} defaultValue={val.email} error={f.email} className="sm:col-span-2" />
            </div>
          </Section>

          <Section step={2} title="Delivery">
            <ZonePicker required error={f.zone} />
            <Field
              label="Address"
              name="address"
              rule="address"
              maxLength={limits.address}
              autoComplete="street-address"
              placeholder="Estate, street, house/apartment no., landmark"
              defaultValue={val.address}
              error={f.address}
              multiline="wrap"
              required
            />
            <Field label="Delivery notes (optional)" name="notes" rule="notes" maxLength={limits.notes} placeholder="Gate code, best time to call…" defaultValue={val.notes} multiline />
          </Section>

          <Section step={3} title="Payment">
            <div className="flex items-start gap-3 rounded-xl border-2 border-emerald-600 bg-emerald-50/50 p-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-emerald-600 text-white">
                <IoPhonePortraitOutline className="h-5 w-5" aria-hidden />
              </span>
              <div className="text-sm">
                <p className="font-semibold">M-Pesa</p>
                <p className="text-neutral-600">
                  After you place the order, you&apos;ll get a prompt on your phone. Enter your M-Pesa PIN to pay — no paybill numbers to type.
                </p>
              </div>
            </div>
          </Section>
        </div>

        <aside className="flex flex-col gap-4 rounded-2xl border border-neutral-200 bg-white p-5 lg:sticky lg:top-40">
          <h2 className="font-semibold">Order summary</h2>
          <ul className="flex max-h-72 flex-col gap-3 overflow-y-auto">
            {lines.map(({ product, variant, qty }) => (
              <li key={product.slug + variant} className="flex items-center gap-3 text-sm">
                <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-neutral-100">
                  <ProductImage product={product} sizes="56px" size="sm" />
                  <span className="absolute -right-0 -top-0 grid h-5 min-w-5 place-items-center rounded-bl-lg bg-neutral-900 px-1 text-[11px] font-semibold text-white">{qty}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{product.name}</p>
                  {variant && <p className="text-xs text-neutral-500">{variant}</p>}
                </div>
                <p className="font-medium">{formatPrice(product.price * qty)}</p>
              </li>
            ))}
          </ul>
          <div className="border-t border-neutral-200 pt-4">
            <Totals subtotal={subtotal} delivery={delivery} total={total} />
          </div>
          {state.error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{state.error}</p>}
          <button
            disabled={pending}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3.5 font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
          >
            <IoLockClosedOutline className="h-4 w-4" aria-hidden />
            {pending ? "Placing order…" : `Pay ${formatPrice(total)} with M-Pesa`}
          </button>
          <p className="text-center text-xs text-neutral-500">
            By placing your order you agree to our <Link href="/help/terms" className="underline">terms</Link>.
          </p>
        </aside>
      </ValidatedForm>
    </>
  );
}

function Section({ step, title, children }: { step: number; title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6">
      <h2 className="flex items-center gap-3 font-semibold">
        <span className="grid h-7 w-7 place-items-center rounded-full bg-neutral-900 text-sm text-white">{step}</span>
        {title}
      </h2>
      {children}
    </section>
  );
}
