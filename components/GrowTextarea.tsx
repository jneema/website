"use client";

import { useCallback, useEffect, useLayoutEffect, useRef } from "react";

type Props = React.TextareaHTMLAttributes<HTMLTextAreaElement> & {
  ref?: React.Ref<HTMLTextAreaElement>;
  /** Look and behave like a one-line input (Enter submits), but wrap and grow for long values. */
  singleLine?: boolean;
};

/** A textarea that grows to fit its content. Done in JS because `field-sizing` isn't in older Safari. */
export function GrowTextarea({
  ref,
  singleLine,
  rows,
  value,
  onInput,
  onKeyDown,
  className = "",
  ...props
}: Props) {
  const own = useRef<HTMLTextAreaElement>(null);

  const fit = useCallback(() => {
    const el = own.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight + el.offsetHeight - el.clientHeight}px`; // add borders back
  }, []);

  // Re-fit when the value changes from outside (e.g. cleared) and when the width changes.
  useLayoutEffect(fit, [fit, value]);
  useEffect(() => {
    const el = own.current;
    if (!el) return;
    let width = el.clientWidth;
    const observer = new ResizeObserver(() => {
      if (el.clientWidth !== width) fit(); // only width changes rewrap; height changes are our own
      width = el.clientWidth;
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [fit]);

  const setRef = (el: HTMLTextAreaElement | null) => {
    own.current = el;
    if (typeof ref === "function") ref(el);
    else if (ref) ref.current = el;
  };

  return (
    <textarea
      {...props}
      ref={setRef}
      value={value}
      rows={rows ?? (singleLine ? 1 : 2)}
      onInput={(e) => {
        fit();
        onInput?.(e);
      }}
      onKeyDown={(e) => {
        if (singleLine && e.key === "Enter" && !e.nativeEvent.isComposing) {
          e.preventDefault();
          e.currentTarget.form?.requestSubmit();
        }
        onKeyDown?.(e);
      }}
      className={`resize-none overflow-hidden ${className}`}
    />
  );
}
