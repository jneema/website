"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";

// Thin progress bar at the very top while a page is loading. Starts on internal
// link clicks and back/forward, finishes when the URL (path or query) changes.
function Bar() {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const [progress, setProgress] = useState<number | null>(null); // null = hidden
  const tick = useRef<ReturnType<typeof setInterval>>(undefined);

  const stop = () => clearInterval(tick.current);

  useEffect(() => {
    const start = () => {
      stop();
      setProgress(8);
      // Ease towards 90% so a slow page still looks alive.
      tick.current = setInterval(
        () => setProgress((p) => (p === null ? p : p + (90 - p) * 0.08)),
        200,
      );
    };

    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)
        return;
      const a = (e.target as Element).closest?.("a");
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      // A button inside a link (e.g. the heart on a product card) doesn't navigate.
      const control = (e.target as Element).closest(
        "button, input, select, textarea, label",
      );
      if (control && a.contains(control)) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin) return;
      if (url.pathname === location.pathname && url.search === location.search)
        return; // same page / hash link
      start();
    };

    document.addEventListener("click", onClick, true);
    window.addEventListener("popstate", start);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", start);
      stop();
    };
  }, []);

  // URL changed → complete, then fade out.
  const url = `${pathname}?${search}`;
  const [lastUrl, setLastUrl] = useState(url);
  if (url !== lastUrl) {
    setLastUrl(url);
    setProgress((p) => (p === null ? null : 100));
  }
  useEffect(() => {
    stop();
    const hide = setTimeout(() => setProgress(null), 400);
    return () => clearTimeout(hide);
  }, [url]);

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-x-0 top-0 z-[100] h-[3px]"
      style={{
        opacity: progress === null || progress === 100 ? 0 : 1,
        transition: "opacity 300ms ease 150ms",
      }}
    >
      <div
        className="h-full bg-accent shadow-[0_0_10px_var(--color-accent)]"
        style={{
          width: `${progress ?? 0}%`,
          transition: progress === null ? "none" : "width 200ms ease-out",
        }}
      />
    </div>
  );
}

// useSearchParams needs a Suspense boundary so static pages stay static.
export function TopLoader() {
  return (
    <Suspense>
      <Bar />
    </Suspense>
  );
}
