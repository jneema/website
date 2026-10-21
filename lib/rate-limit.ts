import { headers } from "next/headers";
import { query } from "./db";

// Fixed-window counters in Postgres, so limits hold across serverless instances.

/**
 * Counts one hit against `key` and says whether it's within `limit` per `windowSeconds`.
 * `retryAfter` is the seconds until the window resets.
 */
export async function rateLimit(
  key: string,
  limit: number,
  windowSeconds: number,
) {
  const [row] = await query<{ count: number; retry_after: number }>(
    `insert into rate_limits (key, count, reset_at) values ($1, 1, now() + make_interval(secs => $2))
     on conflict (key) do update set
       count = case when rate_limits.reset_at <= now() then 1 else rate_limits.count + 1 end,
       reset_at = case when rate_limits.reset_at <= now() then excluded.reset_at else rate_limits.reset_at end
     returning count, ceil(extract(epoch from reset_at - now()))::int as retry_after`,
    [key, windowSeconds],
  );
  // Now and then, clear out windows that ended a while ago.
  if (Math.random() < 0.01)
    await query(
      `delete from rate_limits where reset_at < now() - interval '1 day'`,
    );
  return { ok: row.count <= limit, retryAfter: Math.max(row.retry_after, 1) };
}

/** Several limits at once (e.g. per IP and per phone); fails if any is over. */
export async function rateLimits(
  checks: [key: string, limit: number, windowSeconds: number][],
) {
  const results = await Promise.all(checks.map((c) => rateLimit(...c)));
  const blocked = results.filter((r) => !r.ok);
  return blocked.length
    ? { ok: false, retryAfter: Math.max(...blocked.map((r) => r.retryAfter)) }
    : { ok: true, retryAfter: 0 };
}

/** The visitor's IP. Vercel and most proxies put the client first in x-forwarded-for. */
export async function clientIp() {
  const h = await headers();
  return (
    h.get("x-forwarded-for")?.split(",")[0].trim() ||
    h.get("x-real-ip") ||
    "unknown"
  );
}

export const waitText = (seconds: number) =>
  seconds < 90 ? `${seconds} seconds` : `${Math.ceil(seconds / 60)} minutes`;
