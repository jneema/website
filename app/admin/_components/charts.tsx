import Link from "next/link";
import { IoArrowDown, IoArrowUp, IoRemove } from "react-icons/io5";
import { fmtCompact } from "./format";

// Server-rendered charts: plain HTML bars with CSS hover tooltips, no chart library.

/** Rounds up to 1, 2 or 5 × a power of ten so axis labels read cleanly. */
function niceMax(n: number) {
  if (n <= 0) return 1;
  const pow = 10 ** Math.floor(Math.log10(n));
  return ([1, 2, 5, 10].find((m) => m * pow >= n) ?? 10) * pow;
}

/** Signed change vs the previous period. Up is good for every metric on the dashboard. */
export function Delta({
  now,
  before,
  period,
}: {
  now: number;
  before: number;
  period: string;
}) {
  if (!now && !before)
    return <p className="text-xs text-neutral-400">No data yet</p>;
  const pct = before ? Math.round(((now - before) / before) * 100) : null;
  const Icon =
    pct === null || pct > 0 ? IoArrowUp : pct < 0 ? IoArrowDown : IoRemove;
  const tone =
    pct === null || pct > 0
      ? "text-emerald-700"
      : pct < 0
        ? "text-red-700"
        : "text-neutral-500";
  return (
    <p className="flex items-center gap-1.5 text-xs text-neutral-500">
      <span
        className={`inline-flex items-center gap-0.5 font-semibold tabular-nums ${tone}`}
      >
        <Icon className="h-3 w-3" aria-hidden />
        {pct === null ? "New" : `${Math.abs(pct)}%`}
        <span className="sr-only">
          {pct === null ? "" : pct >= 0 ? " increase" : " decrease"}
        </span>
      </span>
      vs previous {period}
    </p>
  );
}

export function StatTile({
  label,
  value,
  now,
  before,
  period,
}: {
  label: string;
  value: string;
  now: number;
  before: number;
  period: string;
}) {
  return (
    <div className="flex flex-col justify-center gap-1 rounded-xl border border-neutral-200 bg-white px-5 py-4">
      <p className="text-sm text-neutral-500">{label}</p>
      <p className="text-2xl font-semibold tracking-tight">{value}</p>
      <Delta now={now} before={before} period={period} />
    </div>
  );
}

type Day = { day: string; revenue: number; orders: number };

const dayLabel = (day: string, opts: Intl.DateTimeFormatOptions) =>
  new Date(`${day}T12:00:00`).toLocaleDateString("en-KE", opts);

export function RevenueChart({ data }: { data: Day[] }) {
  const max = niceMax(Math.max(...data.map((d) => d.revenue)));
  const ticks = [max, max / 2, 0];
  // ~6 evenly spaced date labels, always including the last day.
  const every = Math.max(1, Math.ceil(data.length / 6));
  const labelled = data
    .map((_, i) => i)
    .filter((i) => (data.length - 1 - i) % every === 0);

  return (
    <figure>
      <div className="flex h-56 gap-2">
        <div
          className="flex w-14 shrink-0 flex-col justify-between text-right text-[11px] tabular-nums text-neutral-400"
          aria-hidden
        >
          {ticks.map((t) => (
            <span key={t}>{t ? fmtCompact(t).replace("KES ", "") : "0"}</span>
          ))}
        </div>
        <div className="relative flex-1">
          {ticks.map((t, i) => (
            <div
              key={t}
              className="absolute inset-x-0 border-t border-neutral-100"
              style={{ top: `${(i / (ticks.length - 1)) * 100}%` }}
              aria-hidden
            />
          ))}
          <div className="absolute inset-0 flex items-end gap-[2px]">
            {data.map((d, i) => {
              const edge =
                i < data.length / 4
                  ? "left-0"
                  : i > (data.length * 3) / 4
                    ? "right-0"
                    : "left-1/2 -translate-x-1/2";
              return (
                <div
                  key={d.day}
                  tabIndex={0}
                  aria-label={`${dayLabel(d.day, { weekday: "short", day: "numeric", month: "short" })}: ${fmtCompact(d.revenue)}, ${d.orders} orders`}
                  className="group relative flex h-full flex-1 items-end justify-center rounded-t outline-none hover:bg-neutral-100/70 focus-visible:bg-neutral-100"
                >
                  <div
                    className="w-full max-w-6 rounded-t-[4px] bg-accent transition group-hover:brightness-110"
                    style={{
                      height: d.revenue
                        ? `max(2px, ${(d.revenue / max) * 100}%)`
                        : 0,
                    }}
                  />
                  <div
                    className={`pointer-events-none absolute -top-2 z-10 hidden -translate-y-full whitespace-nowrap rounded-lg bg-neutral-900 px-3 py-2 text-xs text-white shadow-lg group-hover:block group-focus-visible:block ${edge}`}
                  >
                    <p className="text-neutral-300">
                      {dayLabel(d.day, {
                        weekday: "short",
                        day: "numeric",
                        month: "short",
                      })}
                    </p>
                    <p className="font-semibold tabular-nums">
                      KES {d.revenue.toLocaleString("en-KE")}
                    </p>
                    <p className="text-neutral-300">
                      {d.orders} {d.orders === 1 ? "order" : "orders"}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <div
        className="ml-16 mt-2 flex gap-[2px] text-[11px] text-neutral-400"
        aria-hidden
      >
        {data.map((d, i) => (
          <span key={d.day} className="relative flex-1">
            {labelled.includes(i) && (
              // Phones get every other label so they don't collide.
              <span
                className={`absolute right-0 whitespace-nowrap ${(labelled.length - 1 - labelled.indexOf(i)) % 2 ? "max-sm:hidden" : ""}`}
              >
                {dayLabel(d.day, { day: "numeric", month: "short" })}
              </span>
            )}
          </span>
        ))}
      </div>
      {/* Tables ignore sr-only's 1px box, so the wrapper does the hiding. */}
      <div className="sr-only">
        <table>
          <caption>Revenue per day</caption>
          <thead>
            <tr>
              <th>Day</th>
              <th>Revenue (KES)</th>
              <th>Orders</th>
            </tr>
          </thead>
          <tbody>
            {data.map((d) => (
              <tr key={d.day}>
                <td>{d.day}</td>
                <td>{d.revenue}</td>
                <td>{d.orders}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}

/** Horizontal bar chart for ranked categories (top products, zones). One series, value at the bar tip. */
export function HBarChart({
  rows,
  caption,
}: {
  rows: {
    key: string;
    label: string;
    href?: string;
    value: number;
    display: string;
    detail: string;
  }[];
  caption: string;
}) {
  const max = Math.max(...rows.map((r) => r.value), 1);
  return (
    <figure>
      <ol className="flex flex-col gap-2" aria-label={caption}>
        {rows.map((r) => (
          <li
            key={r.key}
            className="grid grid-cols-[minmax(0,10rem)_1fr] items-center gap-3 text-sm"
          >
            {r.href ? (
              <Link
                href={r.href}
                className="truncate text-neutral-700 hover:text-neutral-900 hover:underline"
              >
                {r.label}
              </Link>
            ) : (
              <span className="truncate text-neutral-700">{r.label}</span>
            )}
            <div
              tabIndex={0}
              aria-label={`${r.label}: ${r.display}, ${r.detail}`}
              className="group relative flex h-8 items-center gap-2 outline-none"
            >
              <div
                className="h-5 rounded-r-[4px] bg-accent transition group-hover:brightness-110"
                style={{ width: `max(2px, ${(r.value / max) * 75}%)` }}
              />
              <span className="shrink-0 text-xs tabular-nums text-neutral-600">
                {r.display}
              </span>
              <div className="pointer-events-none absolute bottom-full left-0 z-10 mb-1 hidden whitespace-nowrap rounded-lg bg-neutral-900 px-3 py-2 text-xs text-white shadow-lg group-hover:block group-focus-visible:block">
                <p className="font-semibold">{r.label}</p>
                <p className="text-neutral-300">
                  {r.display} · {r.detail}
                </p>
              </div>
            </div>
          </li>
        ))}
      </ol>
    </figure>
  );
}

type Outcome = { day: string; paid: number; failed: number; pending: number };

const outcomeSeries = [
  { key: "paid", label: "Paid", color: "bg-emerald-500" },
  { key: "failed", label: "Failed", color: "bg-red-400" },
  { key: "pending", label: "Waiting", color: "bg-amber-400" },
] as const;

/** M-Pesa prompts per day, stacked by outcome. */
export function OutcomeChart({ data }: { data: Outcome[] }) {
  const max = niceMax(
    Math.max(...data.map((d) => d.paid + d.failed + d.pending)),
  );
  const every = Math.max(1, Math.ceil(data.length / 6));
  const labelled = data
    .map((_, i) => i)
    .filter((i) => (data.length - 1 - i) % every === 0);

  return (
    <figure>
      <figcaption className="mb-4 flex flex-wrap gap-4 text-xs text-neutral-600">
        {outcomeSeries.map((s) => (
          <span key={s.key} className="flex items-center gap-1.5">
            <span className={`h-2.5 w-2.5 rounded-sm ${s.color}`} aria-hidden />{" "}
            {s.label}
          </span>
        ))}
      </figcaption>
      <div className="flex h-48 gap-2">
        <div
          className="flex w-8 shrink-0 flex-col justify-between text-right text-[11px] tabular-nums text-neutral-400"
          aria-hidden
        >
          <span>{max}</span>
          <span>{max / 2}</span>
          <span>0</span>
        </div>
        <div className="relative flex-1">
          {[0, 0.5, 1].map((t) => (
            <div
              key={t}
              className="absolute inset-x-0 border-t border-neutral-100"
              style={{ top: `${t * 100}%` }}
              aria-hidden
            />
          ))}
          <div className="absolute inset-0 flex items-end gap-[2px]">
            {data.map((d, i) => {
              const total = d.paid + d.failed + d.pending;
              const edge =
                i < data.length / 4
                  ? "left-0"
                  : i > (data.length * 3) / 4
                    ? "right-0"
                    : "left-1/2 -translate-x-1/2";
              const label = dayLabel(d.day, {
                weekday: "short",
                day: "numeric",
                month: "short",
              });
              return (
                <div
                  key={d.day}
                  tabIndex={0}
                  aria-label={`${label}: ${d.paid} paid, ${d.failed} failed, ${d.pending} waiting`}
                  className="group relative flex h-full flex-1 items-end justify-center rounded-t outline-none hover:bg-neutral-100/70 focus-visible:bg-neutral-100"
                >
                  {/* Stacked bottom-up: paid, failed, waiting. 1px white gaps separate the segments. */}
                  <div
                    className="flex w-full max-w-6 flex-col-reverse gap-px overflow-hidden rounded-t-[4px]"
                    style={{ height: `${(total / max) * 100}%` }}
                  >
                    {outcomeSeries.map(
                      (s) =>
                        d[s.key] > 0 && (
                          <div
                            key={s.key}
                            className={s.color}
                            style={{ flexGrow: d[s.key], minHeight: 2 }}
                          />
                        ),
                    )}
                  </div>
                  <div
                    className={`pointer-events-none absolute -top-2 z-10 hidden -translate-y-full whitespace-nowrap rounded-lg bg-neutral-900 px-3 py-2 text-xs text-white shadow-lg group-hover:block group-focus-visible:block ${edge}`}
                  >
                    <p className="text-neutral-300">{label}</p>
                    {outcomeSeries.map((s) => (
                      <p
                        key={s.key}
                        className="flex items-center gap-1.5 tabular-nums"
                      >
                        <span
                          className={`h-2 w-2 rounded-sm ${s.color}`}
                          aria-hidden
                        />{" "}
                        {d[s.key]} {s.label.toLowerCase()}
                      </p>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <div
        className="ml-10 mt-2 flex gap-[2px] text-[11px] text-neutral-400"
        aria-hidden
      >
        {data.map((d, i) => (
          <span key={d.day} className="relative flex-1">
            {labelled.includes(i) && (
              <span
                className={`absolute right-0 whitespace-nowrap ${(labelled.length - 1 - labelled.indexOf(i)) % 2 ? "max-sm:hidden" : ""}`}
              >
                {dayLabel(d.day, { day: "numeric", month: "short" })}
              </span>
            )}
          </span>
        ))}
      </div>
      <div className="sr-only">
        <table>
          <caption>M-Pesa prompts per day by outcome</caption>
          <thead>
            <tr>
              <th>Day</th>
              <th>Paid</th>
              <th>Failed</th>
              <th>Waiting</th>
            </tr>
          </thead>
          <tbody>
            {data.map((d) => (
              <tr key={d.day}>
                <td>{d.day}</td>
                <td>{d.paid}</td>
                <td>{d.failed}</td>
                <td>{d.pending}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}

/** A headline number without a comparison, with an optional tone for numbers that need action. */
export function PlainTile({
  label,
  value,
  detail,
  alert,
}: {
  label: string;
  value: string;
  detail?: string;
  alert?: boolean;
}) {
  return (
    <div
      className={`flex flex-col justify-center gap-1 rounded-xl border bg-white px-5 py-4 ${alert ? "border-red-200" : "border-neutral-200"}`}
    >
      <p className="text-sm text-neutral-500">{label}</p>
      <p
        className={`text-2xl font-semibold tracking-tight ${alert ? "text-red-700" : ""}`}
      >
        {value}
      </p>
      {detail && <p className="text-xs text-neutral-500">{detail}</p>}
    </div>
  );
}
