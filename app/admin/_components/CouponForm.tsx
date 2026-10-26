"use client";

import { useActionState, useState } from "react";
import { addCoupon, type CouponFormState } from "../actions";
import { buttonClass, inputClass } from "./ui";

function Field({
  label,
  error,
  hint,
  children,
}: {
  label: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1.5 text-sm font-medium">
      {label}
      {children}
      {(error || hint) && (
        <span
          className={`text-xs font-normal ${error ? "text-red-600" : "text-neutral-500"}`}
        >
          {error ?? hint}
        </span>
      )}
    </label>
  );
}

export function CouponForm() {
  const [state, action, pending] = useActionState<CouponFormState, FormData>(
    addCoupon,
    {},
  );
  // Keyed by the response: a success starts empty, an error comes back with what was typed.
  return (
    <CouponFields
      key={JSON.stringify(state)}
      state={state}
      action={action}
      pending={pending}
    />
  );
}

function CouponFields({
  state,
  action,
  pending,
}: {
  state: CouponFormState;
  action: (f: FormData) => void;
  pending: boolean;
}) {
  const val = state.values ?? {};
  const [kind, setKind] = useState(val.kind || "percent");
  const f = state.fields ?? {};

  return (
    <form
      action={action}
      noValidate // the server checks every field and returns inline errors
      className="flex flex-col gap-4"
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Code" error={f.code}>
          <input
            name="code"
            defaultValue={val.code}
            required
            maxLength={30}
            placeholder="KARIBU10"
            autoCapitalize="characters"
            aria-invalid={!!f.code}
            className={`${inputClass} font-mono uppercase`}
          />
        </Field>
        <Field label="Discount" error={f.value}>
          <div className="flex gap-2">
            <select
              name="kind"
              value={kind}
              onChange={(e) => setKind(e.target.value)}
              aria-label="Discount type"
              className={`${inputClass} w-28`}
            >
              <option value="percent">% off</option>
              <option value="fixed">KES off</option>
            </select>
            <input
              name="value"
              defaultValue={val.value}
              inputMode="numeric"
              required
              placeholder={kind === "percent" ? "10" : "500"}
              aria-label="Amount"
              aria-invalid={!!f.value}
              className={inputClass}
            />
          </div>
        </Field>
        <Field label="Minimum order (KES)" error={f.min} hint="Optional">
          <input
            name="min"
            defaultValue={val.min}
            inputMode="numeric"
            placeholder="0"
            aria-invalid={!!f.min}
            className={inputClass}
          />
        </Field>
        <Field
          label="Total uses"
          error={f.maxUses}
          hint="Optional. Empty means no limit."
        >
          <input
            name="maxUses"
            defaultValue={val.maxUses}
            inputMode="numeric"
            placeholder="No limit"
            aria-invalid={!!f.maxUses}
            className={inputClass}
          />
        </Field>
        <Field label="Last day" error={f.expires} hint="Optional">
          <input
            name="expires"
            type="date"
            defaultValue={val.expires}
            aria-invalid={!!f.expires}
            className={inputClass}
          />
        </Field>
        <label className="flex items-center gap-2.5 self-center text-sm sm:col-span-2 lg:col-span-3">
          <input
            type="checkbox"
            name="once"
            defaultChecked={val.once === "on"}
            className="h-4 w-4 accent-accent"
          />
          Once per customer (by phone number)
        </label>
      </div>
      {state.error && (
        <p role="alert" className="text-sm text-red-600">
          {state.error}
        </p>
      )}
      {state.ok && (
        <p role="status" className="text-sm text-emerald-700">
          Coupon created.
        </p>
      )}
      <button disabled={pending} className={`${buttonClass.primary} w-fit`}>
        {pending ? "Creating…" : "Create coupon"}
      </button>
    </form>
  );
}
