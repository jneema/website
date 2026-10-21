"use client";

import { useEffect, useId, useRef, useState } from "react";
import { IoAlertCircle, IoCheckmarkCircle } from "react-icons/io5";
import {
  displayPhone,
  normalizePhone,
  rules,
  type Rule,
} from "@/lib/validation";
import { GrowTextarea } from "./GrowTextarea";

type Props = React.InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  name: string;
  rule?: Rule;
  error?: string; // from the server; shown until the user edits the field
  hint?: string;
  /** true: a growing notes box. "wrap": looks like one line, wraps and grows for long values. */
  multiline?: boolean | "wrap";
};

// Labelled input with inline validation: errors appear once a field is left (or
// on a submit attempt), then update live as the user types.
export function Field({
  label,
  name,
  rule,
  error,
  hint,
  multiline,
  required,
  className = "",
  ...props
}: Props) {
  const id = useId();
  const ref = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  const [touched, setTouched] = useState(false);
  const [local, setLocal] = useState<string>();
  const [filled, setFilled] = useState(false);
  const [serverError, setServerError] = useState(error);
  // A new error from the server replaces whatever the user cleared by typing.
  const [lastError, setLastError] = useState(error);
  if (error !== lastError) {
    setLastError(error);
    setServerError(error);
  }

  const check = (value: string) => {
    const msg =
      rule && (value.trim() || required)
        ? rules[rule](value)
        : required && !value.trim()
          ? `${label} is required.`
          : undefined;
    ref.current?.setCustomValidity(msg ?? "");
    setLocal(msg);
    setFilled(!!value.trim());
    return msg;
  };

  // Prime validity so a submit catches untouched fields.
  useEffect(() => {
    if (ref.current) check(ref.current.value);
  }, [props.defaultValue]); // eslint-disable-line react-hooks/exhaustive-deps

  const shown = serverError ?? (touched ? local : undefined);
  const valid = touched && filled && !shown;

  const handlers = {
    ref,
    id,
    name,
    required,
    "aria-invalid": !!shown,
    "aria-describedby": `${id}-msg`,
    onChange: (
      e: React.ChangeEvent<HTMLInputElement & HTMLTextAreaElement>,
    ) => {
      setServerError(undefined);
      check(e.currentTarget.value);
    },
    onBlur: (e: React.FocusEvent<HTMLInputElement & HTMLTextAreaElement>) => {
      const el = e.currentTarget;
      if (rule === "phone" && normalizePhone(el.value))
        el.value = displayPhone(normalizePhone(el.value)!);
      if (rule === "order") el.value = el.value.trim().toUpperCase();
      check(el.value);
      if (el.value.trim() || touched) setTouched(true);
    },
    onInvalid: (e: React.FormEvent) => {
      e.preventDefault(); // hide the browser bubble; we render our own message
      setTouched(true);
    },
    className: `w-full rounded-lg border bg-white px-3 py-2.5 pr-10 text-sm outline-none transition focus:ring-4 ${
      shown
        ? "border-red-400 bg-red-50/30 focus:border-red-500 focus:ring-red-100"
        : valid
          ? "border-emerald-400 focus:border-emerald-500 focus:ring-emerald-100"
          : "border-neutral-300 focus:border-accent focus:ring-accent/10"
    }`,
  };

  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={id} className="text-sm font-medium">
        {label}
        {!required && !label.includes("optional") && (
          <span className="font-normal text-neutral-400"> (optional)</span>
        )}
      </label>
      <div className="relative">
        {multiline ? (
          <GrowTextarea
            singleLine={multiline === "wrap"}
            placeholder={props.placeholder}
            defaultValue={props.defaultValue}
            maxLength={props.maxLength}
            autoComplete={props.autoComplete}
            {...handlers}
          />
        ) : (
          <input {...props} {...handlers} />
        )}
        {(shown || valid) && (
          <span
            className={`pointer-events-none absolute right-3 top-3 ${shown ? "text-red-500" : "text-emerald-500"}`}
            aria-hidden
          >
            {shown ? (
              <IoAlertCircle className="h-4 w-4" />
            ) : (
              <IoCheckmarkCircle className="h-4 w-4" />
            )}
          </span>
        )}
      </div>
      <p
        id={`${id}-msg`}
        role={shown ? "alert" : undefined}
        className={`min-h-4 text-xs ${shown ? "text-red-600" : "text-neutral-500"}`}
      >
        {shown ?? hint}
      </p>
    </div>
  );
}
