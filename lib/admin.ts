import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

// Single admin account from env. The cookie holds an HMAC of the credentials,
// so changing ADMIN_USERNAME or ADMIN_PASSWORD logs everyone out.

export const COOKIE = "admin_session";

const safeEqual = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

const username = () => process.env.ADMIN_USERNAME || "admin";

export const sessionToken = () =>
  createHmac("sha256", process.env.ADMIN_PASSWORD ?? "").update(`admin-session-v1:${username()}`).digest("hex");

export function checkCredentials(user: string, password: string) {
  if (!process.env.ADMIN_PASSWORD) return false;
  // Evaluate both so timing doesn't reveal which one was wrong.
  const userOk = safeEqual(user, username());
  const passOk = safeEqual(password, process.env.ADMIN_PASSWORD);
  return userOk && passOk;
}

export async function isAdmin() {
  if (!process.env.ADMIN_PASSWORD) return false;
  const value = (await cookies()).get(COOKIE)?.value;
  return !!value && safeEqual(value, sessionToken());
}

/** For admin pages and actions: sends signed-out visitors to the sign-in page. */
export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin/login");
}
