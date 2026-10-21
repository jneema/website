"use client";

import { useEffect, useEffectEvent, useId, useRef, useState, useTransition } from "react";
import type { IconType } from "react-icons";
import {
  IoBicycleOutline,
  IoCheckmarkDoneOutline,
  IoCloseCircleOutline,
  IoEyeOffOutline,
  IoSwapHorizontalOutline,
  IoTrashOutline,
} from "react-icons/io5";
import { buttonClass } from "./ui";

// Custom modal and the shared confirmation dialog used by every admin action
// that needs a second look. No native <dialog> or confirm().

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select, textarea, [tabindex]:not([tabindex="-1"])';

/**
 * Behaviour shared by every overlay (modal, mobile drawer): traps focus inside the panel,
 * closes on Escape, locks page scroll and restores focus to the opener on close.
 */
export function useOverlay(
  open: boolean,
  panel: React.RefObject<HTMLElement | null>,
  onClose: () => void,
) {
  // Always calls the latest onClose without re-running the effect.
  const close = useEffectEvent(onClose);

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    // Focus the element marked data-autofocus, else the first focusable one.
    const items = () => [
      ...(panel.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []),
    ];
    (
      panel.current?.querySelector<HTMLElement>("[data-autofocus]") ??
      items()[0] ??
      panel.current
    )?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        close();
      }
      if (e.key !== "Tab") return;
      const list = items();
      if (!list.length) return e.preventDefault();
      const first = list[0];
      const last = list[list.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      opener?.focus();
    };
  }, [open, panel]);
}

/** Overlay + centred panel. */
export function Modal({
  open,
  onClose,
  labelledBy,
  describedBy,
  children,
}: {
  open: boolean;
  onClose: () => void;
  labelledBy: string;
  describedBy?: string;
  children: React.ReactNode;
}) {
  const panel = useRef<HTMLDivElement>(null);
  useOverlay(open, panel, onClose);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 animate-fade-in bg-neutral-900/40 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden
      />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        tabIndex={-1}
        className="relative w-full max-w-md animate-pop-in rounded-xl border border-neutral-200 bg-white text-left text-sm font-normal normal-case tracking-normal text-neutral-900 shadow-xl outline-none"
      >
        {children}
      </div>
    </div>
  );
}

const tones = {
  danger: {
    icon: "bg-red-50 text-red-600",
    button: "bg-red-600 hover:bg-red-700",
  },
  warning: {
    icon: "bg-amber-50 text-amber-600",
    button: "bg-amber-600 hover:bg-amber-700",
  },
  info: {
    icon: "bg-blue-50 text-blue-600",
    button: "bg-blue-600 hover:bg-blue-700",
  },
  success: {
    icon: "bg-emerald-50 text-emerald-600",
    button: "bg-emerald-600 hover:bg-emerald-700",
  },
  neutral: {
    icon: "bg-neutral-100 text-neutral-700",
    button: "bg-neutral-900 hover:bg-neutral-700",
  },
};

/** Icon and colour per kind of action, so the same action always looks the same. */
export const confirmKinds = {
  delete: { tone: "danger", icon: IoTrashOutline },
  cancel: { tone: "danger", icon: IoCloseCircleOutline },
  hide: { tone: "warning", icon: IoEyeOffOutline },
  dispatch: { tone: "info", icon: IoBicycleOutline },
  deliver: { tone: "success", icon: IoCheckmarkDoneOutline },
  change: { tone: "neutral", icon: IoSwapHorizontalOutline },
} satisfies Record<string, { tone: keyof typeof tones; icon: IconType }>;

export type ConfirmKind = keyof typeof confirmKinds;

export type ConfirmCopy = {
  kind: ConfirmKind;
  title: string;
  description: React.ReactNode;
  confirmLabel: string;
  dismissLabel?: string; // when "Cancel" would be ambiguous, e.g. cancelling an order
};

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  pending,
  kind,
  title,
  description,
  confirmLabel,
  dismissLabel = "Cancel",
}: ConfirmCopy & {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  pending?: boolean;
}) {
  const id = useId();
  const { tone, icon: Icon } = confirmKinds[kind];
  return (
    <Modal
      open={open}
      onClose={pending ? () => {} : onClose}
      labelledBy={`${id}-title`}
      describedBy={`${id}-desc`}
    >
      <div className="flex flex-col items-center gap-4 px-6 pb-5 pt-7 text-center">
        <span
          className={`grid h-12 w-12 place-items-center rounded-full ${tones[tone].icon}`}
        >
          <Icon className="h-6 w-6" aria-hidden />
        </span>
        <div className="flex flex-col gap-1.5">
          <h2 id={`${id}-title`} className="text-base font-semibold">
            {title}
          </h2>
          <div id={`${id}-desc`} className="text-sm text-neutral-500">
            {description}
          </div>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 rounded-b-xl border-t border-neutral-100 bg-neutral-50 px-6 py-3">
        <button
          type="button"
          data-autofocus
          onClick={onClose}
          disabled={pending}
          className={buttonClass.secondary}
        >
          {dismissLabel}
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={pending}
          className={`inline-flex items-center justify-center rounded-lg px-4 py-2 text-sm font-semibold text-white transition disabled:opacity-60 ${tones[tone].button}`}
        >
          {pending ? "Working…" : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

/**
 * A button that asks for confirmation, then runs a server action with `fields`
 * as its form data. The page refreshes (or redirects) through the action itself.
 */
export function ConfirmAction({
  action,
  fields,
  confirm,
  className,
  children,
  label,
}: {
  action: (form: FormData) => Promise<unknown>;
  fields: Record<string, string>;
  confirm: ConfirmCopy;
  className: string;
  children: React.ReactNode;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();

  const run = () =>
    start(async () => {
      const form = new FormData();
      for (const [k, v] of Object.entries(fields)) form.set(k, v);
      await action(form);
      setOpen(false);
    });

  return (
    <>
      <button
        type="button"
        aria-label={label}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className={className}
      >
        {children}
      </button>
      <ConfirmDialog
        {...confirm}
        open={open}
        pending={pending}
        onClose={() => setOpen(false)}
        onConfirm={run}
      />
    </>
  );
}
