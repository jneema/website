"use client";

// In-page link that glides to its target (instantly for people who prefer
// reduced motion) and moves keyboard focus there, instead of a hard jump.
export function ScrollLink({
  to,
  className,
  children,
}: {
  to: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <a
      href={`#${to}`}
      className={className}
      onClick={(e) => {
        const target = document.getElementById(to);
        if (!target) return;
        e.preventDefault();
        const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
        target.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
        target.focus({ preventScroll: true });
        history.replaceState(null, "", `#${to}`);
      }}
    >
      {children}
    </a>
  );
}
