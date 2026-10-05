import { mkdirSync } from "node:fs";
import postgres from "postgres";
import { seedProducts } from "./seed";

// One tiny query() over Postgres. Uses DATABASE_URL (Neon, Supabase, Railway…)
// when set; otherwise an embedded Postgres (PGlite) stored in .data/ for local dev.

type Query = <T = Record<string, unknown>>(text: string, params?: unknown[]) => Promise<T[]>;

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
];

// Insert the starter catalogue once. Tracked in meta so deleting every product
// in admin doesn't bring them back on the next restart.
async function seed(run: Query) {
  const [done] = await run(`select 1 from meta where key = 'seeded'`);
  if (done) return;
  for (const [i, p] of seedProducts.entries()) {
    await run(
      `insert into products (slug, name, price, old_price, category, image, variants, stock, tags, position)
       values ($1, $2, $3, $4, $5, $6, $7::text::jsonb, $8, $9::text::jsonb, $10) on conflict do nothing`,
      [p.slug, p.name, p.price, p.oldPrice ?? null, p.category, p.image ?? null, p.variants ? JSON.stringify(p.variants) : null, p.stock, p.tags ? JSON.stringify(p.tags) : null, i],
    );
  }
  await run(`insert into meta (key, value) values ('seeded', now()::text)`);
}

async function connect(): Promise<Query> {
  let run: Query;
  if (process.env.DATABASE_URL) {
    // onnotice: skip "relation already exists" chatter from the create-if-not-exists schema on every start.
    const sql = postgres(process.env.DATABASE_URL, { max: 5, onnotice: () => {} });
    run = (text, params = []) => sql.unsafe(text, params as never[]) as never;
  } else {
    const { PGlite } = await import("@electric-sql/pglite");
    mkdirSync(".data", { recursive: true });
    const db = new PGlite(".data/pglite");
    run = async (text, params) => (await db.query(text, params)).rows as never;
  }
  for (const statement of SCHEMA) await run(statement);
  await seed(run);
  return run;
}

// Reuse one connection across dev hot reloads.
const g = globalThis as unknown as { __db?: Promise<Query> };

export const query: Query = async (text, params) => (await (g.__db ??= connect()))(text, params);
