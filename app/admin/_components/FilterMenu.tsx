"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { IoCheckmark, IoFunnel, IoFunnelOutline } from "react-icons/io5";

export type FilterOption = {
  href: string;
  label: string;
  count?: number;
  selected: boolean;
};

const WIDTH = 224;

// Column filter dropdown. Positioned against the viewport so the table's
// horizontal scroll container doesn't clip it.
export function FilterMenu({
  label,
  active,
  options,
  align = "left",
}: {
  label: string;
  active: boolean;
  options: FilterOption[];
  align?: "left" | "right";
}) {
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ top: number; left: number }>();

  useEffect(() => {
    if (!pos) return;
    const close = (e: Event) => {
      if (
        e instanceof KeyboardEvent
          ? e.key === "Escape"
          : !menu.current?.contains(e.target as Node) &&
            !button.current?.contains(e.target as Node)
      )
        setPos(undefined);
    };
    const reset = () => setPos(undefined);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    window.addEventListener("scroll", reset, true);
    window.addEventListener("resize", reset);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
      window.removeEventListener("scroll", reset, true);
      window.removeEventListener("resize", reset);
    };
  }, [pos]);

  const toggle = () => {
    if (pos) return setPos(undefined);
    const r = button.current!.getBoundingClientRect();
    const left = align === "right" ? r.right - WIDTH : r.left;
    setPos({
      top: r.bottom + 4,
      left: Math.max(8, Math.min(left, window.innerWidth - WIDTH - 8)),
    });
  };

  const Icon = active ? IoFunnel : IoFunnelOutline;
  return (
    <>
      <button
        ref={button}
        type="button"
        onClick={toggle}
        aria-expanded={!!pos}
        aria-label={`Filter by ${label}${active ? " (filtered)" : ""}`}
        className={`grid h-6 w-6 place-items-center rounded transition hover:bg-neutral-200 ${active ? "text-accent" : "text-neutral-400 hover:text-neutral-700"}`}
      >
        <Icon className="h-3.5 w-3.5" aria-hidden />
      </button>
      {pos && (
        <div
          ref={menu}
          role="menu"
          style={{
            position: "fixed",
            top: pos.top,
            left: pos.left,
            width: WIDTH,
          }}
          className="z-50 rounded-lg border border-neutral-200 bg-white py-1 text-sm font-normal normal-case tracking-normal text-neutral-900 shadow-lg"
        >
          <p className="px-3 pb-1 pt-1.5 text-xs font-medium text-neutral-500">
            {label}
          </p>
          {options.map((o) => (
            <Link
              key={o.href}
              href={o.href}
              role="menuitemradio"
              aria-checked={o.selected}
              onClick={() => setPos(undefined)}
              className="flex items-center gap-2 px-3 py-1.5 hover:bg-neutral-100"
            >
              <IoCheckmark
                className={`h-4 w-4 shrink-0 ${o.selected ? "text-neutral-900" : "invisible"}`}
                aria-hidden
              />
              <span className="flex-1 truncate">{o.label}</span>
              {o.count !== undefined && (
                <span className="text-xs tabular-nums text-neutral-400">
                  {o.count}
                </span>
              )}
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
