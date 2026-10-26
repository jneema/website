import Link from "next/link";
import { IoArrowDown, IoArrowUp, IoClose } from "react-icons/io5";
import { FilterMenu } from "./FilterMenu";

// Sortable / filterable table headers driven by the URL, so every view is linkable.

export type Params = Record<string, string | undefined>;

/** `base` with `params` overridden by `updates`; empty values are dropped. */
export function link(base: string, params: Params, updates: Params = {}) {
  const sp = new URLSearchParams(
    Object.entries({ ...params, ...updates }).filter(
      (e): e is [string, string] => !!e[1],
    ),
  );
  return sp.size ? `${base}?${sp}` : base;
}

type Sort = {
  key: string;
  current: string;
  dir: "asc" | "desc";
  firstDir?: "asc" | "desc";
};
// `value` is the filter's effective value (defaults to the URL param); it counts as
// "on" when it differs from `defaultValue`.
type Filter = {
  param: string;
  options: { value?: string; label: string; count?: number }[];
  value?: string;
  defaultValue?: string;
};

export function Th({
  label,
  base,
  params,
  sort,
  filter,
  align = "left",
  className = "",
}: {
  label: string;
  base: string;
  params: Params;
  sort?: Sort;
  filter?: Filter;
  align?: "left" | "right";
  className?: string;
}) {
  const sorted = sort && sort.current === sort.key;
  const nextDir = sorted
    ? sort.dir === "asc"
      ? "desc"
      : "asc"
    : (sort?.firstDir ?? "desc");
  const Arrow = sorted && sort.dir === "asc" ? IoArrowUp : IoArrowDown;
  const arrow = (
    <Arrow
      className={`h-3 w-3 ${sorted ? "" : "opacity-0 group-hover:opacity-50"}`}
      aria-hidden
    />
  );
  const current = filter && (filter.value ?? params[filter.param]);
  const menu = filter && (
    <FilterMenu
      label={label}
      align={align}
      active={current !== filter.defaultValue}
      options={filter.options.map((o) => ({
        href: link(base, params, { [filter.param]: o.value }),
        label: o.label,
        count: o.count,
        selected: current === o.value,
      }))}
    />
  );

  return (
    <th
      scope="col"
      aria-sort={
        sorted ? (sort.dir === "asc" ? "ascending" : "descending") : undefined
      }
      className={`whitespace-nowrap px-3 py-2.5 font-medium first:pl-5 last:pr-5 ${className}`}
    >
      <div
        className={`flex items-center gap-1 ${align === "right" ? "justify-end" : ""}`}
      >
        {align === "right" && menu}
        {sort ? (
          <Link
            href={link(base, params, { sort: sort.key, dir: nextDir })}
            className={`group flex items-center gap-1 hover:text-neutral-900 ${sorted ? "text-neutral-900" : ""}`}
          >
            {/* Arrow sits on the inner side so labels line up with their column's values. */}
            {align === "right" && arrow}
            {label}
            {align === "left" && arrow}
          </Link>
        ) : (
          label
        )}
        {align === "left" && menu}
      </div>
    </th>
  );
}

/** Removable chips for the filters that are on, above a table. */
export function ActiveFilters({
  items,
  clearAll,
}: {
  items: { label: string; clear: string }[];
  clearAll: string;
}) {
  if (!items.length) return null;
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      {items.map((i) => (
        <Link
          key={i.label}
          href={i.clear}
          className="flex items-center gap-1 rounded-full border border-neutral-300 bg-white py-1 pl-3 pr-2 transition hover:border-accent hover:text-accent"
        >
          {i.label}
          <IoClose
            className="h-3.5 w-3.5 text-neutral-500"
            aria-label="Remove filter"
          />
        </Link>
      ))}
      {items.length > 1 && (
        <Link
          href={clearAll}
          className="px-1 text-neutral-500 hover:text-neutral-900 hover:underline"
        >
          Clear all
        </Link>
      )}
    </div>
  );
}

export const theadClass =
  "border-b border-neutral-200 bg-neutral-50 text-left text-xs uppercase tracking-wide text-neutral-500";
export const tdClass = "px-3 py-3 first:pl-5 last:pr-5";
