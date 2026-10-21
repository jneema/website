import {
  createHash,
  randomBytes,
  randomInt,
  timingSafeEqual,
} from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { store } from "./data";
import { query } from "./db";
import { layout, sendEmail } from "./email";
import { claimOrders } from "./orders";

// Customer accounts. Sign-in is a 6-digit code sent by email: no passwords to store or reset.
// The session cookie holds a random token; only its hash is kept in the database.

export type Customer = {
  id: string;
  email: string;
  name: string | null;
  phone: string | null;
  created_at: Date;
};

const COOKIE = "session";
const SESSION_DAYS = 60;
const CODE_MINUTES = 10;
const MAX_CODE_ATTEMPTS = 5;

const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");
const codeHash = (email: string, code: string) =>
  sha256(`login-code:${email}:${code}`);

export const normalizeEmail = (email: string) => email.trim().toLowerCase();

/** Emails a fresh sign-in code, replacing any earlier one. */
export async function sendLoginCode(email: string) {
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  await query(
    `insert into login_codes (email, code_hash, expires_at, attempts) values ($1, $2, now() + make_interval(mins => $3), 0)
     on conflict (email) do update set code_hash = excluded.code_hash, expires_at = excluded.expires_at, attempts = 0`,
    [email, codeHash(email, code), CODE_MINUTES],
  );
  await sendEmail({
    to: email,
    subject: `${code} is your ${store.name} sign-in code`,
    ...layout({
      heading: `Your sign-in code: ${code}`,
      body: `Enter this code to sign in to ${store.name}. It works for ${CODE_MINUTES} minutes.\n\nDidn't ask for it? You can ignore this email.`,
    }),
  });
}

/** Checks a code and, if right, signs the customer in (creating the account on first sign-in). */
export async function verifyLoginCode(
  email: string,
  code: string,
): Promise<{ ok: true; customer: Customer } | { ok: false; error: string }> {
  const [row] = await query<{
    code_hash: string;
    expired: boolean;
    attempts: number;
  }>(
    `update login_codes set attempts = attempts + 1 where email = $1 returning code_hash, expires_at < now() as expired, attempts`,
    [email],
  );
  if (!row || row.expired)
    return { ok: false, error: "That code has expired. Send a new one." };
  if (row.attempts > MAX_CODE_ATTEMPTS)
    return { ok: false, error: "Too many wrong tries. Send a new code." };
  const given = Buffer.from(codeHash(email, code.replace(/\D/g, "")));
  if (!timingSafeEqual(given, Buffer.from(row.code_hash)))
    return {
      ok: false,
      error: "That code isn't right. Check the email and try again.",
    };

  await query(`delete from login_codes where email = $1`, [email]);
  const [customer] = await query<Customer>(
    `insert into customers (id, email, last_login_at) values ($1, $2, now())
     on conflict (email) do update set last_login_at = now() returning *`,
    [`cus_${randomBytes(10).toString("hex")}`, email],
  );
  await claimOrders(customer.id, email);

  const token = randomBytes(32).toString("base64url");
  await query(
    `insert into customer_sessions (token_hash, customer_id, expires_at) values ($1, $2, now() + make_interval(days => $3))`,
    [sha256(token), customer.id, SESSION_DAYS],
  );
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 86400,
  });
  return { ok: true, customer };
}

/** The signed-in customer, or undefined. Cached per request. */
export const getCustomer = cache(async () => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return undefined;
  const [customer] = await query<Customer>(
    `select c.* from customer_sessions s join customers c on c.id = s.customer_id where s.token_hash = $1 and s.expires_at > now()`,
    [sha256(token)],
  );
  return customer;
});

/** For account pages and actions: sends signed-out visitors to sign in, then back to `next`. */
export async function requireCustomer(next = "/account") {
  const customer = await getCustomer();
  if (!customer) redirect(`/account/login?next=${encodeURIComponent(next)}`);
  return customer;
}

export async function signOut() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token)
    await query(`delete from customer_sessions where token_hash = $1`, [
      sha256(token),
    ]);
  jar.delete(COOKIE);
}

export async function updateProfile(
  id: string,
  p: { name: string | null; phone: string | null },
) {
  await query(`update customers set name = $2, phone = $3 where id = $1`, [
    id,
    p.name,
    p.phone,
  ]);
}

/** Only allow redirects within the site after sign-in. */
export const safeNext = (next: string | undefined | null) =>
  next && /^\/(?!\/)/.test(next) ? next : "/account";

export async function accountCount() {
  const [row] = await query<{ n: number }>(
    `select count(*)::int as n from customers`,
  );
  return row.n;
}
