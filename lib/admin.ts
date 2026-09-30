import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

// Single-password admin. The cookie holds an HMAC of the password, so changing
// ADMIN_PASSWORD logs everyone out.

export const COOKIE = "admin_session";

const safeEqual = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

export const sessionToken = () =>
  createHmac("sha256", process.env.ADMIN_PASSWORD ?? "").update("admin-session-v1").digest("hex");

export const checkPassword = (input: string) => !!process.env.ADMIN_PASSWORD && safeEqual(input, process.env.ADMIN_PASSWORD);

export async function isAdmin() {
  if (!process.env.ADMIN_PASSWORD) return false;
  const value = (await cookies()).get(COOKIE)?.value;
  return !!value && safeEqual(value, sessionToken());
}
