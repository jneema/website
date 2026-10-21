"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getProduct } from "@/lib/catalog";
import {
  getCustomer,
  normalizeEmail,
  safeNext,
  sendLoginCode,
  signOut,
  updateProfile,
  verifyLoginCode,
} from "@/lib/customers";
import { subscribe, unsubscribeEmail } from "@/lib/marketing";
import { hasBought } from "@/lib/orders";
import { clientIp, rateLimits, waitText } from "@/lib/rate-limit";
import { saveReview } from "@/lib/reviews";
import { normalizePhone, rules } from "@/lib/validation";
import { setSaved } from "@/lib/wishlist";

// ---- Sign in ----

export type LoginState = {
  step: "email" | "code";
  email?: string;
  error?: string;
  next?: string;
};

export async function requestLoginCode(
  prev: LoginState,
  form: FormData,
): Promise<LoginState> {
  const email = normalizeEmail(String(form.get("email") ?? ""));
  const next = safeNext(String(form.get("next") ?? ""));
  if (!email || rules.email(email))
    return {
      step: "email",
      email,
      next,
      error: "Enter a valid email address.",
    };

  // Each request sends an email, so limit per address and per visitor.
  const limit = await rateLimits([
    [`login-code:email:${email}`, 3, 600],
    [`login-code:ip:${await clientIp()}`, 10, 600],
  ]);
  if (!limit.ok)
    return {
      step: prev.email === email ? "code" : "email",
      email,
      next,
      error: `Too many codes requested. Try again in ${waitText(limit.retryAfter)}.`,
    };

  try {
    await sendLoginCode(email);
  } catch (e) {
    console.error("Sign-in email failed", e);
    return {
      step: "email",
      email,
      next,
      error: "We couldn't send the email. Please try again in a moment.",
    };
  }
  return { step: "code", email, next };
}

export async function checkLoginCode(
  _: LoginState,
  form: FormData,
): Promise<LoginState> {
  const email = normalizeEmail(String(form.get("email") ?? ""));
  const next = safeNext(String(form.get("next") ?? ""));
  const state = { step: "code" as const, email, next };
  const code = String(form.get("code") ?? "").replace(/\D/g, "");
  if (code.length !== 6)
    return { ...state, error: "Enter the 6-digit code from the email." };

  // Codes also lock after 5 wrong tries; this stops one visitor cycling through many emails.
  const limit = await rateLimits([
    [`login-verify:ip:${await clientIp()}`, 20, 600],
  ]);
  if (!limit.ok)
    return {
      ...state,
      error: `Too many tries. Please wait ${waitText(limit.retryAfter)}.`,
    };

  const result = await verifyLoginCode(email, code);
  if (!result.ok) return { ...state, error: result.error };
  redirect(next);
}

export async function signOutAction() {
  await signOut();
  redirect("/");
}

// ---- Profile ----

export type ProfileState = {
  error?: string;
  fields?: Partial<Record<"name" | "phone", string>>;
  saved?: boolean;
};

export async function saveProfile(
  _: ProfileState,
  form: FormData,
): Promise<ProfileState> {
  const customer = await getCustomer();
  if (!customer) redirect("/account/login");
  const name = String(form.get("name") ?? "").trim();
  const phoneInput = String(form.get("phone") ?? "").trim();
  const fields: ProfileState["fields"] = {};
  if (name && rules.name(name)) fields.name = rules.name(name);
  if (phoneInput && rules.phone(phoneInput))
    fields.phone = rules.phone(phoneInput);
  if (Object.keys(fields).length) return { fields };

  await updateProfile(customer.id, {
    name: name || null,
    phone: phoneInput ? normalizePhone(phoneInput) : null,
  });
  if (form.get("marketing") === "on")
    await subscribe(customer.email, name || null, "account");
  else await unsubscribeEmail(customer.email);
  revalidatePath("/", "layout");
  return { saved: true };
}

// ---- Newsletter ----

export type NewsletterState = { ok?: boolean; error?: string };

export async function subscribeNewsletter(
  _: NewsletterState,
  form: FormData,
): Promise<NewsletterState> {
  const email = normalizeEmail(String(form.get("email") ?? ""));
  if (!email || rules.email(email))
    return { error: "Enter a valid email address." };
  const limit = await rateLimits([
    [`newsletter:ip:${await clientIp()}`, 5, 3600],
  ]);
  if (!limit.ok)
    return { error: `Please try again in ${waitText(limit.retryAfter)}.` };
  await subscribe(email, null, "footer");
  return { ok: true };
}

// ---- Wishlist ----

/** Returns false when signed out, so the button can send the shopper to sign in. */
export async function toggleWishlist(
  slug: string,
  saved: boolean,
): Promise<{ signedIn: boolean }> {
  const customer = await getCustomer();
  if (!customer) return { signedIn: false };
  if (saved && !(await getProduct(slug))) return { signedIn: true };
  await setSaved(customer.id, slug, saved);
  revalidatePath("/account/wishlist");
  return { signedIn: true };
}

// ---- Reviews ----

export type ReviewState = { error?: string; saved?: boolean };

export async function submitReview(
  _: ReviewState,
  form: FormData,
): Promise<ReviewState> {
  const customer = await getCustomer();
  if (!customer) return { error: "Sign in to leave a review." };
  const slug = String(form.get("slug") ?? "");
  const rating = Number(form.get("rating"));
  const body = String(form.get("body") ?? "")
    .trim()
    .slice(0, 2000);
  const author =
    String(form.get("author") ?? "")
      .trim()
      .slice(0, 60) ||
    customer.name ||
    "Customer";
  if (!Number.isInteger(rating) || rating < 1 || rating > 5)
    return { error: "Choose a star rating." };
  if (!(await hasBought(customer.id, slug)))
    return { error: "Only customers who bought this product can review it." };

  const limit = await rateLimits([[`review:${customer.id}`, 10, 3600]]);
  if (!limit.ok)
    return { error: `Please try again in ${waitText(limit.retryAfter)}.` };

  await saveReview({
    product_slug: slug,
    customer_id: customer.id,
    author,
    rating,
    body: body || null,
  });
  revalidatePath(`/product/${slug}`);
  return { saved: true };
}
