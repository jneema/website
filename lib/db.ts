import { mkdirSync } from "node:fs";
import postgres from "postgres";
import { seedCategories, seedProducts } from "./seed";

// One tiny query() over Postgres. Uses DATABASE_URL (Neon, Supabase, Railway…)
// when set; otherwise an embedded Postgres (PGlite) stored in .data/ for local dev
// (PGLITE_DIR=memory:// keeps it in memory, for tests).

export type Query = <T = Record<string, unknown>>(
  text: string,
  params?: unknown[],
) => Promise<T[]>;

const SCHEMA = [
  `create table if not exists orders (
    id text primary key,
    access_key text not null,
    created_at timestamptz not null default now(),
    name text not null,
    phone text not null,
    email text,
    zone_id text not null,
    address text not null,
    notes text,
    items jsonb not null,
    subtotal integer not null,
    delivery_fee integer not null,
    total integer not null,
    status text not null default 'pending_payment',
    checkout_request_id text unique,
    payment_attempts integer not null default 0,
    payment_error text,
    mpesa_receipt text,
    paid_at timestamptz,
    checked_at timestamptz
  )`,
  `create index if not exists orders_status_idx on orders (status, created_at desc)`,
  `create index if not exists orders_phone_idx on orders (phone, created_at desc)`,
  `create table if not exists products (
    slug text primary key,
    name text not null,
    description text,
    price integer not null,
    old_price integer,
    category text not null,
    image text,
    variants jsonb,
    stock integer not null default 0,
    tags jsonb,
    active boolean not null default true,
    position integer not null default 0,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
  )`,
  `create table if not exists images (
    id text primary key,
    content_type text not null,
    data bytea not null,
    created_at timestamptz not null default now()
  )`,
  `create table if not exists meta (key text primary key, value text)`,
  // Earlier STK attempts on an order, so a late callback for one of them still finds the order.
  `alter table orders add column if not exists past_checkout_ids jsonb not null default '[]'::jsonb`,
  // Which attempt actually paid, to tell a redelivered callback from a second payment.
  `alter table orders add column if not exists paid_checkout_id text`,
  // Repair JSON saved as a quoted string by early deploys on hosted Postgres (double-encoded). No-op once fixed.
  `update products set variants = (variants #>> '{}')::jsonb where jsonb_typeof(variants) = 'string'`,
  `update products set tags = (tags #>> '{}')::jsonb where jsonb_typeof(tags) = 'string'`,
  `update orders set items = (items #>> '{}')::jsonb where jsonb_typeof(items) = 'string'`,

  // Whether the order's items are currently taken out of stock. Orders reserve stock when placed;
  // before this column existed, stock was only taken on payment.
  `alter table orders add column if not exists stock_held boolean`,
  `update orders set stock_held = status in ('paid', 'dispatched', 'delivered') where stock_held is null`,
  `alter table orders alter column stock_held set default false`,
  `alter table orders add column if not exists payment_started_at timestamptz`,
  `alter table orders add column if not exists customer_id text`,
  `create index if not exists orders_customer_idx on orders (customer_id, created_at desc)`,
  `alter table orders add column if not exists coupon_code text`,
  `alter table orders add column if not exists discount integer not null default 0`,
  `alter table orders add column if not exists marketing_opt_in boolean not null default false`,
  `alter table orders add column if not exists reminder_sent_at timestamptz`,

  // Every M-Pesa prompt sent, with its outcome. Ids starting "nostk_" are prompts that never went out.
  `create table if not exists payments (
    checkout_request_id text primary key,
    order_id text not null,
    amount integer not null,
    phone text not null,
    status text not null default 'pending',
    reason text,
    receipt text,
    paid_amount integer,
    refund_status text,
    refund_reason text,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
  )`,
  `create index if not exists payments_created_idx on payments (created_at desc)`,
  `create index if not exists payments_order_idx on payments (order_id)`,

  `create table if not exists rate_limits (key text primary key, count integer not null, reset_at timestamptz not null)`,

  `create table if not exists categories (
    slug text primary key,
    name text not null,
    icon text not null default 'cube',
    position integer not null default 0,
    created_at timestamptz not null default now()
  )`,

  `create table if not exists customers (
    id text primary key,
    email text not null unique,
    name text,
    phone text,
    created_at timestamptz not null default now(),
    last_login_at timestamptz
  )`,
  `create table if not exists login_codes (
    email text primary key,
    code_hash text not null,
    expires_at timestamptz not null,
    attempts integer not null default 0
  )`,
  `create table if not exists customer_sessions (
    token_hash text primary key,
    customer_id text not null,
    expires_at timestamptz not null,
    created_at timestamptz not null default now()
  )`,

  `create table if not exists coupons (
    code text primary key,
    kind text not null,
    value integer not null,
    min_subtotal integer not null default 0,
    max_uses integer,
    uses integer not null default 0,
    once_per_customer boolean not null default false,
    expires_at timestamptz,
    active boolean not null default true,
    created_at timestamptz not null default now()
  )`,

  `create table if not exists reviews (
    id text primary key,
    product_slug text not null,
    customer_id text not null,
    author text not null,
    rating integer not null,
    body text,
    verified boolean not null default false,
    hidden boolean not null default false,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    unique (product_slug, customer_id)
  )`,
  `create index if not exists reviews_product_idx on reviews (product_slug, created_at desc)`,

  `create table if not exists wishlist (
    customer_id text not null,
    product_slug text not null,
    created_at timestamptz not null default now(),
    primary key (customer_id, product_slug)
  )`,

  `create table if not exists subscribers (
    email text primary key,
    name text,
    token text not null unique,
    source text not null,
    subscribed_at timestamptz not null default now(),
    unsubscribed_at timestamptz
  )`,
  `create table if not exists campaigns (
    id text primary key,
    subject text not null,
    body text not null,
    recipients integer not null default 0,
    created_at timestamptz not null default now(),
    sent_at timestamptz
  )`,
];

// One-off data steps, each tracked in meta so it runs once per database.
const once: { key: string; run: (q: Query) => Promise<void> }[] = [
  {
    // Starter catalogue. Tracked so deleting every product in admin doesn't bring them back.
    key: "seeded",
    run: async (q) => {
      for (const [i, p] of seedProducts.entries()) {
        await q(
          `insert into products (slug, name, price, old_price, category, image, variants, stock, tags, position)
           values ($1, $2, $3, $4, $5, $6, $7::text::jsonb, $8, $9::text::jsonb, $10) on conflict do nothing`,
          [
            p.slug,
            p.name,
            p.price,
            p.oldPrice ?? null,
            p.category,
            p.image ?? null,
            p.variants ? JSON.stringify(p.variants) : null,
            p.stock,
            p.tags ? JSON.stringify(p.tags) : null,
            i,
          ],
        );
      }
    },
  },
  {
    // Categories used to be fixed in code; start the table with them.
    key: "categories_seeded",
    run: async (q) => {
      for (const [i, c] of seedCategories.entries()) {
        await q(
          `insert into categories (slug, name, icon, position) values ($1, $2, $3, $4) on conflict do nothing`,
          [c.slug, c.name, c.icon, i],
        );
      }
    },
  },
  {
    // Payment history from before the payments table: one row per STK attempt we know of.
    key: "payments_backfilled",
    run: async (q) => {
      await q(
        `insert into payments (checkout_request_id, order_id, amount, phone, status, reason, receipt, created_at, updated_at)
         select checkout_request_id, id, total, phone,
           case when paid_checkout_id = checkout_request_id or (paid_checkout_id is null and status in ('paid', 'dispatched', 'delivered')) then 'paid'
                when status = 'pending_payment' then 'pending' else 'failed' end,
           case when status = 'failed' then payment_error end,
           case when paid_checkout_id = checkout_request_id or paid_checkout_id is null then mpesa_receipt end,
           created_at, coalesce(paid_at, checked_at, created_at)
         from orders where checkout_request_id is not null on conflict do nothing`,
      );
      await q(
        `insert into payments (checkout_request_id, order_id, amount, phone, status, reason, created_at)
         select p.id, o.id, o.total, o.phone, case when p.id = o.paid_checkout_id then 'paid' else 'failed' end,
           case when p.id = o.paid_checkout_id then null else 'Replaced by a newer prompt' end, o.created_at
         from orders o cross join lateral jsonb_array_elements_text(o.past_checkout_ids) as p(id) on conflict do nothing`,
      );
    },
  },
];

type Db = {
  query: Query;
  transaction: <T>(fn: (q: Query) => Promise<T>) => Promise<T>;
};

async function connect(): Promise<Db> {
  let db: Db;
  if (process.env.DATABASE_URL) {
    const sql = postgres(process.env.DATABASE_URL, {
      max: 5,
      // Transaction poolers (Supabase on port 6543, Neon's pooler, PgBouncer) hand each
      // query to whichever server connection is free. Prepared statements, and even
      // two queries sent down one connection at once (pipelining), can leave queries
      // stuck there until the 2-minute statement timeout: admin pages took a minute
      // to load. So: plain queries, one at a time per connection.
      prepare: false,
      max_pipeline: 0,
      // Give up on a dead connection instead of hanging the page.
      connect_timeout: 10,
      // onnotice: skip "relation already exists" chatter from the create-if-not-exists schema on every start.
      onnotice: () => {},
    } as Parameters<typeof postgres>[1]); // max_pipeline is a real option missing from the types
    const wrap =
      (s: postgres.Sql | postgres.ReservedSql): Query =>
      (text, params = []) =>
        s.unsafe(text, params as never[]) as never;
    db = {
      query: wrap(sql),
      // sql.begin() needs pipelining, so transactions run on a reserved connection.
      transaction: async (fn) => {
        const conn = await sql.reserve();
        try {
          await conn.unsafe("begin");
          const result = await fn(wrap(conn));
          await conn.unsafe("commit");
          return result;
        } catch (e) {
          await conn.unsafe("rollback").catch(() => {});
          throw e;
        } finally {
          conn.release();
        }
      },
    };
  } else {
    const { PGlite } = await import("@electric-sql/pglite");
    const dir = process.env.PGLITE_DIR || ".data/pglite";
    if (!dir.includes("://")) mkdirSync(".data", { recursive: true });
    const pg = new PGlite(dir);
    db = {
      query: async (text, params) =>
        (await pg.query(text, params)).rows as never,
      transaction: (fn) =>
        pg.transaction((tx) =>
          fn(
            async (text, params) =>
              (await tx.query(text, params)).rows as never,
          ),
        ),
    };
  }
  for (const statement of SCHEMA) await db.query(statement);
  for (const step of once) {
    const [done] = await db.query(`select 1 from meta where key = $1`, [
      step.key,
    ]);
    if (done) continue;
    await step.run(db.query);
    await db.query(
      `insert into meta (key, value) values ($1, now()::text) on conflict do nothing`,
      [step.key],
    );
  }
  return db;
}

// Reuse one connection across dev hot reloads.
const g = globalThis as unknown as { __db?: Promise<Db> };
const db = () => (g.__db ??= connect());

export const query: Query = async (text, params) =>
  (await db()).query(text, params);

/**
 * Runs `fn` in a transaction: everything commits together, or nothing does if it throws.
 * Inside, use only the `q` it's given (PGlite has one connection, so `query` would wait forever).
 */
export const transaction = async <T>(fn: (q: Query) => Promise<T>) =>
  (await db()).transaction(fn);
