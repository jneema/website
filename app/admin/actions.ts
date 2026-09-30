"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { checkCredentials, COOKIE, isAdmin, sessionToken } from "@/lib/admin";
import { setStatus, statuses, type OrderStatus } from "@/lib/orders";

export async function login(form: FormData) {
  if (!checkCredentials(String(form.get("username") ?? "").trim(), String(form.get("password") ?? ""))) redirect("/admin?error=1");
  (await cookies()).set(COOKIE, sessionToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/admin",
    maxAge: 60 * 60 * 24 * 7,
  });
  redirect("/admin");
}

export async function logout() {
  (await cookies()).delete({ name: COOKIE, path: "/admin" });
  redirect("/admin");
}

export async function updateStatus(form: FormData) {
  if (!(await isAdmin())) redirect("/admin");
  const status = String(form.get("status")) as OrderStatus;
  if (!statuses.includes(status)) return;
  await setStatus(String(form.get("id")), status);
  revalidatePath("/admin");
}
