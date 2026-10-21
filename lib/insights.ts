import { query } from "./db";

// Dashboard numbers. "Sales" means orders that were paid for (paid, dispatched
// or delivered), dated by when the order was placed, in Nairobi time.

const SOLD = `status in ('paid', 'dispatched', 'delivered')`;
const TZ = "Africa/Nairobi";

export const ranges = [
  { days: 7, label: "7 days" },
  { days: 30, label: "30 days" },
  { days: 90, label: "90 days" },
];

type Totals = {
  revenue: number;
  orders: number;
  customers: number;
  units: number;
  attempted: number;
};

async function totals(fromDaysAgo: number, toDaysAgo: number): Promise<Totals> {
  const [row] = await query<Totals>(
    `select
       coalesce(sum(total) filter (where ${SOLD}), 0)::int as revenue,
       (count(*) filter (where ${SOLD}))::int as orders,
       (count(distinct phone) filter (where ${SOLD}))::int as customers,
       coalesce(sum((select sum((i->>'qty')::int) from jsonb_array_elements(items) i)) filter (where ${SOLD}), 0)::int as units,
       -- orders that reached a payment outcome (ignores ones still waiting)
       (count(*) filter (where status <> 'pending_payment' or created_at < now() - interval '1 hour'))::int as attempted
     from orders
     where created_at >= now() - make_interval(days => $1) and created_at < now() - make_interval(days => $2)`,
    [fromDaysAgo, toDaysAgo],
  );
  return row;
}

export async function summary(days: number) {
  const [current, previous] = await Promise.all([
    totals(days, 0),
    totals(days * 2, days),
  ]);
  return { current, previous };
}

export async function dailySales(days: number) {
  const rows = await query<{ day: string; revenue: number; orders: number }>(
    `select to_char(created_at at time zone '${TZ}', 'YYYY-MM-DD') as day, sum(total)::int as revenue, count(*)::int as orders
     from orders where ${SOLD} and created_at >= now() - make_interval(days => $1)
     group by 1 order by 1`,
    [days],
  );
  const byDay = new Map(rows.map((r) => [r.day, r]));
  // Fill empty days so the chart has one bar per day.
  const today = new Date(new Date().toLocaleString("en-US", { timeZone: TZ }));
  return Array.from({ length: days }, (_, i) => {
    const d = new Date(today);
    d.setDate(d.getDate() - (days - 1 - i));
    const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    return byDay.get(day) ?? { day, revenue: 0, orders: 0 };
  });
}

export async function topProducts(days: number, limit = 5) {
  return query<{ slug: string; name: string; units: number; revenue: number }>(
    `select i->>'slug' as slug, max(i->>'name') as name, sum((i->>'qty')::int)::int as units,
       sum((i->>'qty')::int * (i->>'price')::int)::int as revenue
     from orders, jsonb_array_elements(items) i
     where ${SOLD} and created_at >= now() - make_interval(days => $1)
     group by 1 order by revenue desc limit $2`,
    [days, limit],
  );
}

export async function salesByZone(days: number) {
  return query<{ zone_id: string; orders: number; revenue: number }>(
    `select zone_id, count(*)::int as orders, sum(total)::int as revenue
     from orders where ${SOLD} and created_at >= now() - make_interval(days => $1)
     group by 1 order by revenue desc`,
    [days],
  );
}

export async function lowStock(threshold = 5) {
  return query<{ slug: string; name: string; stock: number }>(
    `select slug, name, stock from products where active and stock <= $1 order by stock, name`,
    [threshold],
  );
}

export type Customer = {
  phone: string;
  name: string;
  email: string | null;
  orders: number;
  spent: number;
  first_order: Date;
  last_order: Date;
};

// Customers are identified by phone number (there are no accounts). Only paid orders count.
export const customerSorts = {
  name: "lower(max(name))",
  orders: "count(*)",
  spent: "sum(total)",
  last: "max(created_at)",
  first: "min(created_at)",
} as const;

type CustomerOptions = {
  q?: string;
  buyers?: "repeat" | "once";
  sort?: keyof typeof customerSorts;
  dir?: "asc" | "desc";
  limit?: number;
};

export async function customers({
  q,
  buyers,
  sort = "spent",
  dir = "desc",
  limit = 200,
}: CustomerOptions = {}) {
  const params: unknown[] = [limit];
  const having: string[] = [];
  if (q) {
    params.push(
      `%${q.replace(/[\\%_]/g, "\\$&")}%`,
      /^[\d\s+]{3,}$/.test(q)
        ? q.replace(/\D/g, "").replace(/^(254|0)/, "")
        : null,
    );
    having.push(
      `(max(name) ilike $2 or ($3::text is not null and phone like '%' || $3 || '%'))`,
    );
  }
  if (buyers)
    having.push(buyers === "repeat" ? "count(*) > 1" : "count(*) = 1");
  return query<Customer>(
    `select phone,
       (array_agg(name order by created_at desc))[1] as name,
       (array_agg(email order by created_at desc) filter (where email is not null))[1] as email,
       count(*)::int as orders, sum(total)::int as spent, min(created_at) as first_order, max(created_at) as last_order
     from orders where ${SOLD}
     group by phone ${having.length ? "having " + having.join(" and ") : ""}
     order by ${customerSorts[sort] ?? "sum(total)"} ${dir === "asc" ? "asc" : "desc"}, phone limit $1`,
    params,
  );
}
