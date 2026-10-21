"use client";

import { useActionState } from "react";
import { Field } from "@/components/Field";
import { limits } from "@/lib/validation";
import { saveProfile, type ProfileState } from "./actions";

export function ProfileForm({
  email,
  name,
  phone,
  subscribed,
}: {
  email: string;
  name: string;
  phone: string;
  subscribed: boolean;
}) {
  const [state, action, pending] = useActionState<ProfileState, FormData>(
    saveProfile,
    {},
  );
  const f = state.fields ?? {};
  return (
    <form
      action={action}
      className="flex flex-col gap-4 rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6"
    >
      <div className="flex flex-col gap-1">
        <p className="text-sm font-medium">Email</p>
        <p className="text-sm text-neutral-600">{email}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Full name"
          name="name"
          rule="name"
          autoComplete="name"
          maxLength={limits.name}
          defaultValue={name}
          error={f.name}
        />
        <Field
          label="M-Pesa phone number"
          name="phone"
          rule="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          defaultValue={phone}
          error={f.phone}
          hint="Filled in at checkout"
        />
      </div>
      <label className="flex items-start gap-2.5 text-sm text-neutral-600">
        <input
          type="checkbox"
          name="marketing"
          defaultChecked={subscribed}
          className="mt-0.5 h-4 w-4 accent-accent"
        />
        Email me offers and new arrivals. Unsubscribe any time.
      </label>
      <div className="flex items-center gap-3">
        <button
          disabled={pending}
          className="rounded-xl bg-neutral-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-neutral-700 disabled:opacity-60"
        >
          {pending ? "Saving…" : "Save"}
        </button>
        {state.saved && (
          <p role="status" className="text-sm text-emerald-600">
            Saved.
          </p>
        )}
      </div>
    </form>
  );
}
