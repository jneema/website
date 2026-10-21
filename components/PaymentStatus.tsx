"use client";

import { useEffect, useState, useTransition } from "react";
import {
  IoAlertCircle,
  IoCheckmarkCircle,
  IoCloseCircle,
  IoCubeOutline,
  IoPhonePortraitOutline,
  IoRefresh,
} from "react-icons/io5";
import { retryPayment } from "@/app/(shop)/checkout/actions";
import { formatPrice } from "@/lib/data";
import type { OrderStatus } from "@/lib/order-status";

type Props = {
  id: string;
  accessKey: string;
  phone: string;
  total: number;
  initial: {
    status: OrderStatus;
    error: string | null;
    receipt: string | null;
  };
};

const steps: { status: OrderStatus; label: string }[] = [
  { status: "paid", label: "Paid" },
  { status: "dispatched", label: "Out for delivery" },
  { status: "delivered", label: "Delivered" },
];

export function PaymentStatus({ id, accessKey, phone, total, initial }: Props) {
  const [s, setS] = useState(initial);
  const [waitedLong, setWaitedLong] = useState(false);
  const [retrying, startRetry] = useTransition();

  // Poll while the customer is entering their PIN.
  useEffect(() => {
    if (s.status !== "pending_payment") return;
    const poll = setInterval(async () => {
      const res = await fetch(`/api/orders/${id}?k=${accessKey}`, {
        cache: "no-store",
      });
      if (res.ok) setS(await res.json());
    }, 4000);
    const slow = setTimeout(() => setWaitedLong(true), 60_000);
    return () => {
      clearInterval(poll);
      clearTimeout(slow);
    };
  }, [s.status, id, accessKey]);

  const retry = () =>
    startRetry(async () => {
      const r = await retryPayment(id, accessKey);
      setWaitedLong(false);
      setS(
        r.error
          ? { ...s, status: "failed", error: r.error }
          : { ...s, status: "pending_payment", error: null },
      );
    });

  if (s.status === "pending_payment") {
    return (
      <Banner
        tone="wait"
        icon={<IoPhonePortraitOutline className="h-7 w-7 animate-pulse" />}
        title="Check your phone"
      >
        <p>
          We&apos;ve sent an M-Pesa prompt to <strong>{phone}</strong>. Enter
          your PIN to pay <strong>{formatPrice(total)}</strong>.
        </p>
        <p className="mt-2 flex items-center gap-2 text-xs text-neutral-500">
          <span className="h-3 w-3 animate-spin rounded-full border-2 border-neutral-300 border-t-accent" />{" "}
          Waiting for confirmation…
        </p>
        {waitedLong && (
          <RetryButton
            onClick={retry}
            busy={retrying}
            label="Didn't get it? Resend prompt"
          />
        )}
      </Banner>
    );
  }

  if (s.status === "failed") {
    return (
      <Banner
        tone="error"
        icon={<IoAlertCircle className="h-7 w-7" />}
        title="Payment not completed"
      >
        <p>
          {s.error ?? "The payment didn't go through."} Your order is saved —
          you can try again.
        </p>
        <RetryButton
          onClick={retry}
          busy={retrying}
          label={`Pay ${formatPrice(total)} again`}
        />
      </Banner>
    );
  }

  if (s.status === "cancelled") {
    return (
      <Banner
        tone="error"
        icon={<IoCloseCircle className="h-7 w-7" />}
        title="Order cancelled"
      >
        <p>
          This order has been cancelled. Contact us if you think this is a
          mistake.
        </p>
      </Banner>
    );
  }

  const current = steps.findIndex((x) => x.status === s.status);
  return (
    <Banner
      tone="success"
      icon={<IoCheckmarkCircle className="h-7 w-7" />}
      title={
        s.status === "delivered"
          ? "Delivered — enjoy!"
          : "Payment received — thank you!"
      }
    >
      {s.receipt && (
        <p>
          M-Pesa receipt: <strong className="font-mono">{s.receipt}</strong>
        </p>
      )}
      <ol className="mt-4 grid grid-cols-3 gap-2">
        {steps.map((step, i) => (
          <li key={step.status} className="flex flex-col gap-1.5">
            <span
              className={`h-1.5 rounded-full ${i <= current ? "bg-emerald-600" : "bg-neutral-200"}`}
            />
            <span
              className={`flex items-center gap-1 text-xs ${i <= current ? "font-semibold text-emerald-700" : "text-neutral-400"}`}
            >
              {i === 1 && <IoCubeOutline className="h-3.5 w-3.5" aria-hidden />}{" "}
              {step.label}
            </span>
          </li>
        ))}
      </ol>
    </Banner>
  );
}

function Banner({
  tone,
  icon,
  title,
  children,
}: {
  tone: "wait" | "error" | "success";
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
}) {
  const styles = {
    wait: "border-accent/30 bg-accent/5 text-accent",
    error: "border-red-200 bg-red-50 text-red-600",
    success: "border-emerald-200 bg-emerald-50 text-emerald-600",
  }[tone];
  return (
    <section
      aria-live="polite"
      className={`flex gap-4 rounded-2xl border p-5 sm:p-6 ${styles}`}
    >
      <span className="shrink-0">{icon}</span>
      <div className="flex-1 text-sm text-neutral-700">
        <h2 className="mb-1 text-lg font-bold text-neutral-900">{title}</h2>
        {children}
      </div>
    </section>
  );
}

function RetryButton({
  onClick,
  busy,
  label,
}: {
  onClick: () => void;
  busy: boolean;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      disabled={busy}
      className="mt-4 flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
    >
      <IoRefresh
        className={`h-4 w-4 ${busy ? "animate-spin" : ""}`}
        aria-hidden
      />{" "}
      {busy ? "Sending…" : label}
    </button>
  );
}
