"use client";

import { useActionState } from "react";
import {
  subscribeNewsletter,
  type NewsletterState,
} from "@/app/(shop)/account/actions";

// Footer sign-up for offers. Single opt-in; every email has an unsubscribe link.
export function NewsletterForm() {
  const [state, action, pending] = useActionState<NewsletterState, FormData>(
    subscribeNewsletter,
    {},
  );
  if (state.ok)
    return (
      <p role="status" className="text-sm text-emerald-400">
        You&apos;re on the list. Watch your inbox for offers.
      </p>
    );
  return (
    <form action={action} className="flex flex-col gap-2">
      <label htmlFor="newsletter-email" className="font-medium text-white">
        Get offers by email
      </label>
      <div className="flex gap-2">
        <input
          id="newsletter-email"
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="you@example.com"
          aria-invalid={!!state.error}
          aria-describedby="newsletter-msg"
          className="w-full min-w-0 rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white outline-none placeholder:text-neutral-500 focus:border-accent"
        />
        <button
          disabled={pending}
          className="shrink-0 rounded-lg bg-accent px-4 text-sm font-semibold text-white hover:brightness-110 disabled:opacity-60"
        >
          {pending ? "…" : "Join"}
        </button>
      </div>
      <p
        id="newsletter-msg"
        role={state.error ? "alert" : undefined}
        className="min-h-4 text-xs text-red-400"
      >
        {state.error}
      </p>
    </form>
  );
}
