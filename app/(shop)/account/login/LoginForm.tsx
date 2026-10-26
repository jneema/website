"use client";

import { useActionState } from "react";
import { IoMailOutline } from "react-icons/io5";
import { checkLoginCode, requestLoginCode, type LoginState } from "../actions";

const inputClass =
  "w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-accent focus:ring-4 focus:ring-accent/10 aria-invalid:border-red-400 aria-invalid:focus:border-red-500 aria-invalid:focus:ring-red-100";
const buttonClass =
  "w-full rounded-xl bg-accent py-3 font-semibold text-white transition hover:brightness-110 disabled:opacity-60";

// Two steps: email, then the 6-digit code we send to it. New emails get an account automatically.
export function LoginForm({ next }: { next: string }) {
  const [sent, send, sending] = useActionState<LoginState, FormData>(
    requestLoginCode,
    { step: "email", next },
  );
  const [checked, check, checking] = useActionState<LoginState, FormData>(
    checkLoginCode,
    { step: "code" },
  );
  const error = sent.error ?? checked.error;

  if (sent.step === "email") {
    return (
      <form
        action={send}
        className="flex flex-col gap-4 rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6"
      >
        <p className="text-sm text-neutral-600">
          Enter your email and we&apos;ll send you a code. No password needed.
          New here? This creates your account.
        </p>
        <input type="hidden" name="next" value={next} />
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Email
          <input
            name="email"
            type="email"
            required
            autoComplete="email"
            autoFocus
            defaultValue={sent.email}
            aria-invalid={!!error}
            className={inputClass}
          />
        </label>
        {error && (
          <p
            role="alert"
            className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
          >
            {error}
          </p>
        )}
        <button disabled={sending} className={buttonClass}>
          {sending ? "Sending…" : "Email me a code"}
        </button>
      </form>
    );
  }

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6">
      <p className="flex items-start gap-3 text-sm text-neutral-600">
        <IoMailOutline
          className="mt-0.5 h-5 w-5 shrink-0 text-accent"
          aria-hidden
        />
        <span>
          We sent a 6-digit code to{" "}
          <strong className="text-neutral-900">{sent.email}</strong>. It works
          for 10 minutes. Check your spam folder if it isn&apos;t there.
        </span>
      </p>
      <form action={check} className="flex flex-col gap-4">
        <input type="hidden" name="email" value={sent.email} />
        <input type="hidden" name="next" value={next} />
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Code
          <input
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9 ]*"
            maxLength={7}
            required
            autoFocus
            aria-invalid={!!error}
            className={`${inputClass} text-center font-mono text-xl tracking-[0.4em]`}
          />
        </label>
        {error && (
          <p
            role="alert"
            className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
          >
            {error}
          </p>
        )}
        <button disabled={checking} className={buttonClass}>
          {checking ? "Checking…" : "Sign in"}
        </button>
      </form>
      <form action={send} className="text-center text-sm text-neutral-500">
        <input type="hidden" name="email" value={sent.email} />
        <input type="hidden" name="next" value={next} />
        Didn&apos;t get it?{" "}
        <button
          disabled={sending}
          className="font-medium text-accent hover:underline disabled:opacity-60"
        >
          Send a new code
        </button>
      </form>
    </div>
  );
}
