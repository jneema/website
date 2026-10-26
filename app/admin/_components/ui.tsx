import Link from "next/link";
import type { IconType } from "react-icons";

// Small building blocks shared by admin pages.

export const inputClass =
  "w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-accent focus:ring-4 focus:ring-accent/10 aria-invalid:border-red-400 aria-invalid:focus:border-red-500 aria-invalid:focus:ring-red-100 aria-invalid:bg-red-50/30";

export const buttonClass = {
  primary:
    "inline-flex items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white transition hover:brightness-110 disabled:opacity-50",
  secondary:
    "inline-flex items-center justify-center gap-2 rounded-lg border border-accent bg-white px-4 py-2 text-sm font-medium text-accent transition hover:bg-accent hover:text-white disabled:pointer-events-none disabled:opacity-50",
  danger:
    "inline-flex items-center justify-center gap-2 rounded-lg border border-red-600 bg-white px-4 py-2 text-sm font-medium text-red-600 transition hover:bg-red-600 hover:text-white disabled:pointer-events-none disabled:opacity-50",
};

export function PageHeader({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children?: React.ReactNode;
}) {
  return (
    // Stacked on phones so the actions never squeeze the title; side by side from sm up.
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {description && (
          <p className="mt-1 text-sm text-neutral-500">{description}</p>
        )}
      </div>
      {children && (
        <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
          {children}
        </div>
      )}
    </div>
  );
}

export function Card({
  title,
  action,
  children,
  className = "",
  flush,
}: {
  title?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  flush?: boolean;
}) {
  return (
    <section
      className={`flex flex-col rounded-xl border border-neutral-200 bg-white ${className}`}
    >
      {title && (
        <div className="flex min-h-13 items-center justify-between gap-3 border-b border-neutral-100 px-5 py-3">
          <h2 className="text-sm font-semibold">{title}</h2>
          {action}
        </div>
      )}
      <div className={flush ? "" : "p-5"}>{children}</div>
    </section>
  );
}

export function Empty({
  icon: Icon,
  children,
}: {
  icon?: IconType;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-2 px-5 py-10 text-center text-sm text-neutral-500">
      {Icon && <Icon className="h-8 w-8 text-neutral-300" aria-hidden />}
      {children}
    </div>
  );
}

/** Segmented control of links (e.g. date ranges). Its outer edge lines up with cards. */
export function Tabs({
  items,
  label,
}: {
  items: { href: string; label: string; active: boolean }[];
  label: string;
}) {
  return (
    <nav
      aria-label={label}
      className="flex w-fit gap-1 rounded-lg border border-neutral-200 bg-neutral-50 p-1"
    >
      {items.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          aria-current={t.active ? "page" : undefined}
          className={`rounded-md px-3 py-1 text-sm font-medium transition ${
            t.active
              ? "bg-white text-neutral-900 shadow-sm ring-1 ring-neutral-200"
              : "text-neutral-500 hover:text-neutral-900"
          }`}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}

export function Notice({
  tone = "success",
  children,
}: {
  tone?: "success" | "info";
  children: React.ReactNode;
}) {
  return (
    <p
      role="status"
      className={`rounded-lg border px-5 py-3 text-sm ${tone === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-neutral-200 bg-white text-neutral-700"}`}
    >
      {children}
    </p>
  );
}

/** GET search box that keeps other filters as hidden fields. */
export function SearchForm({
  placeholder,
  q,
  keep = {},
}: {
  placeholder: string;
  q?: string;
  keep?: Record<string, string | undefined>;
}) {
  return (
    <form role="search" className="flex w-full gap-2 sm:max-w-sm">
      {Object.entries(keep).map(
        ([k, v]) => v && <input key={k} type="hidden" name={k} value={v} />,
      )}
      <input
        type="search"
        name="q"
        defaultValue={q}
        placeholder={placeholder}
        aria-label={placeholder}
        className={inputClass}
      />
      <button className={buttonClass.secondary}>Search</button>
    </form>
  );
}
