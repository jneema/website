"use client";

import { useEffect, useId, useRef, useState } from "react";
import { IoChevronDown } from "react-icons/io5";

// Long text that starts as a few lines fading out, and opens in place. The
// toggle only shows when the text is actually cut off.
export function ExpandableText({
  text,
  className = "",
}: {
  text: string;
  className?: string;
}) {
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [overflows, setOverflows] = useState(false);

  // Re-checked on resize: a phone cuts off text a desktop shows in full.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const observer = new ResizeObserver(() => {
      if (!open) setOverflows(el.scrollHeight > el.clientHeight + 1);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [open]);

  const collapsed = !open && overflows;

  return (
    <div className="flex flex-col gap-2">
      <div
        ref={box}
        id={id}
        className={`whitespace-pre-line leading-relaxed ${open ? "" : "max-h-[7.5em] overflow-hidden"} ${collapsed ? "[mask-image:linear-gradient(to_bottom,black_55%,transparent)]" : ""} ${className}`}
      >
        {text}
      </div>
      {(overflows || open) && (
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-controls={id}
          className="flex w-fit items-center gap-1 text-sm font-semibold text-neutral-900 hover:text-accent"
        >
          {open ? "Show less" : "Show more"}
          <IoChevronDown
            className={`h-4 w-4 transition ${open ? "rotate-180" : ""}`}
            aria-hidden
          />
        </button>
      )}
    </div>
  );
}
