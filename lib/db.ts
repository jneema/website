import { mkdirSync } from "node:fs";
import postgres from "postgres";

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
];

async function connect(): Promise<Query> {
  let run: Query;
  if (process.env.DATABASE_URL) {
    const sql = postgres(process.env.DATABASE_URL, { max: 5 });
    run = (text, params = []) => sql.unsafe(text, params as never[]) as never;
  } else {
    const { PGlite } = await import("@electric-sql/pglite");
    mkdirSync(".data", { recursive: true });
    const db = new PGlite(".data/pglite");
    run = async (text, params) => (await db.query(text, params)).rows as never;
  }
  for (const statement of SCHEMA) await run(statement);
  return run;
}

// Reuse one connection across dev hot reloads.
const g = globalThis as unknown as { __db?: Promise<Query> };

export const query: Query = async (text, params) => (await (g.__db ??= connect()))(text, params);
