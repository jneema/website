// Display helpers for admin pages. Times are shown in Nairobi time.

const TZ = "Africa/Nairobi";

export const fmtDateTime = (d: Date | string) =>
  new Date(d).toLocaleString("en-KE", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: TZ,
  });

export const fmtDate = (d: Date | string) =>
  new Date(d).toLocaleDateString("en-KE", {
    dateStyle: "medium",
    timeZone: TZ,
  });

/** KES 12.5K / KES 1.2M for chart axes and tight spaces. */
export const fmtCompact = (n: number) =>
  `KES ${new Intl.NumberFormat("en-KE", { notation: "compact", maximumFractionDigits: 1 }).format(n)}`;

export function timeAgo(d: Date | string) {
  const s = (Date.now() - new Date(d).getTime()) / 1000;
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 86400 * 30) return `${Math.floor(s / 86400)}d ago`;
  return fmtDate(d);
}

export const itemCount = (items: { qty: number }[]) =>
  items.reduce((n, i) => n + i.qty, 0);
