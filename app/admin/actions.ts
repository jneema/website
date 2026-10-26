"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  checkCredentials,
  COOKIE,
  requireAdmin,
  sessionToken,
} from "@/lib/admin";
import {
  createProduct,
  deleteImage,
  deleteProduct,
  getProduct,
  imageTypes,
  MAX_IMAGE_BYTES,
  saveImage,
  setActive,
  setStock,
  slugify,
  updateProduct,
  type ProductInput,
} from "@/lib/catalog";
import {
  createCategory,
  deleteCategory,
  getCategory,
  moveCategory,
  updateCategory,
} from "@/lib/categories";
import {
  createCoupon,
  deleteCoupon,
  normalizeCode,
  setCouponActive,
} from "@/lib/coupons";
import { productTags } from "@/lib/data";
import { sendCampaign, sendCampaignTest } from "@/lib/marketing";
import { setStatus, statuses, type OrderStatus } from "@/lib/orders";
import { markRefunded } from "@/lib/payments";
import { clientIp, rateLimit, waitText } from "@/lib/rate-limit";
import { deleteReview, setReviewHidden } from "@/lib/reviews";
import { moveImagesToStorage } from "@/lib/storage";
import { categoryIcons } from "@/components/CategoryIcon";

export async function login(form: FormData) {
  // Slows down password guessing: 5 tries per IP per 15 minutes.
  const limit = await rateLimit(`admin-login:${await clientIp()}`, 5, 900);
  if (!limit.ok) redirect(`/admin/login?wait=${limit.retryAfter}`);
  if (
    !checkCredentials(
      String(form.get("username") ?? "").trim(),
      String(form.get("password") ?? ""),
    )
  )
    redirect("/admin/login?error=1");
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
  redirect("/admin/login");
}

// Storefront pages show stock and products, so refresh everything after a change.
const refresh = () => revalidatePath("/", "layout");

export async function updateStatus(
  form: FormData,
): Promise<{ error?: string }> {
  await requireAdmin();
  const status = String(form.get("status")) as OrderStatus;
  if (!statuses.includes(status)) return {};
  const result = await setStatus(String(form.get("id")), status);
  refresh();
  return result;
}

export type ProductFormState = {
  error?: string;
  fields?: Partial<
    Record<
      "name" | "slug" | "price" | "oldPrice" | "stock" | "category" | "image",
      string
    >
  >;
};

export async function saveProduct(
  _: ProductFormState,
  form: FormData,
): Promise<ProductFormState> {
  await requireAdmin();
  const v = (k: string) => String(form.get(k) ?? "").trim();
  const editing = v("original");
  const fields: ProductFormState["fields"] = {};

  const name = v("name");
  if (!name) fields.name = "Enter a product name.";
  else if (name.length > 120)
    fields.name = "Keep the name under 120 characters.";

  const slug = editing || slugify(v("slug") || name);
  if (!editing && !slug)
    fields.slug = "Enter a URL name using letters or numbers.";

  const whole = (k: string) =>
    v(k) === "" ? undefined : /^\d+$/.test(v(k)) ? Number(v(k)) : NaN;
  const price = whole("price");
  if (price === undefined) fields.price = "Enter a price.";
  else if (Number.isNaN(price) || price < 1)
    fields.price = "Enter a whole number of shillings, e.g. 1500.";
  const oldPrice = whole("oldPrice");
  if (Number.isNaN(oldPrice))
    fields.oldPrice = "Enter a whole number, or leave it empty.";
  else if (oldPrice !== undefined && price && oldPrice <= price)
    fields.oldPrice = "Should be higher than the price, or leave it empty.";
  const stock = whole("stock") ?? 0;
  if (Number.isNaN(stock)) fields.stock = "Enter a whole number, 0 or more.";

  const category = v("category");
  if (!(await getCategory(category))) fields.category = "Choose a category.";

  let image = v("imageUrl") || undefined;
  if (image && !/^(https:\/\/|\/api\/images\/)/.test(image))
    fields.image = "Image links must start with https://";
  const file = form.get("imageFile");
  if (file instanceof File && file.size > 0) {
    if (!imageTypes.includes(file.type))
      fields.image = "Upload a JPG, PNG, WebP, AVIF or GIF.";
    else if (file.size > MAX_IMAGE_BYTES)
      fields.image = "Photo is over 4MB. Try a smaller one.";
  }

  if (Object.keys(fields).length) return { fields };

  if (file instanceof File && file.size > 0) {
    try {
      image = await saveImage(file);
    } catch (e) {
      console.error("Photo upload failed", e);
      return {
        fields: { image: "The photo couldn't be uploaded. Please try again." },
      };
    }
  }

  const product: ProductInput = {
    name,
    description: v("description").slice(0, 4000) || undefined,
    price: price!,
    oldPrice,
    category,
    image,
    variants: [
      ...new Set(
        v("variants")
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      ),
    ].slice(0, 30),
    stock,
    tags: productTags.map((t) => t.key).filter((k) => form.get(`tag:${k}`)),
    active: form.get("active") === "on",
  };

  if (editing) {
    const before = await getProduct(editing, { all: true });
    if (!before)
      return {
        error: "This product was deleted. Go back to the product list.",
      };
    await updateProduct(editing, product);
    if (before.image !== image) await deleteImage(before.image);
  } else if (!(await createProduct(slug, product))) {
    return {
      fields: {
        slug: `"${slug}" is already used by another product. Choose a different URL name.`,
      },
    };
  }

  refresh();
  redirect(`/admin/products?saved=${encodeURIComponent(slug)}`);
}

export async function toggleActive(form: FormData) {
  await requireAdmin();
  await setActive(String(form.get("slug")), form.get("active") === "true");
  refresh();
}

export async function updateStock(form: FormData) {
  await requireAdmin();
  const stock = Number(form.get("stock"));
  if (!Number.isInteger(stock) || stock < 0) return;
  await setStock(String(form.get("slug")), stock);
  refresh();
}

export async function removeProduct(form: FormData) {
  await requireAdmin();
  const slug = String(form.get("slug"));
  const product = await getProduct(slug, { all: true });
  await deleteProduct(slug);
  await deleteImage(product?.image);
  refresh();
  redirect("/admin/products?deleted=1");
}

export async function moveImages() {
  await requireAdmin();
  const moved = await moveImagesToStorage();
  refresh();
  redirect(`/admin/products?moved=${moved}`);
}

// ---- Payments ----

export async function refundDone(form: FormData) {
  await requireAdmin();
  await markRefunded(String(form.get("id")));
  revalidatePath("/admin", "layout");
}

// ---- Categories ----

export type CategoryFormState = {
  error?: string;
  ok?: boolean;
  values?: { name: string; icon: string };
};

export async function addCategory(
  _: CategoryFormState,
  form: FormData,
): Promise<CategoryFormState> {
  await requireAdmin();
  const name = String(form.get("name") ?? "").trim();
  const icon = String(form.get("icon") ?? "cube");
  const slug = slugify(String(form.get("slug") ?? "").trim() || name);
  // Sent back on errors so the form keeps what was typed.
  const values = { name, icon };
  if (!name) return { error: "Enter a category name.", values };
  if (name.length > 40)
    return { error: "Keep the name under 40 characters.", values };
  if (!slug || ["all", "sale"].includes(slug))
    return {
      error: "Choose a different name: that web address is taken.",
      values,
    };
  if (
    !(await createCategory({
      slug,
      name,
      icon: icon in categoryIcons ? icon : "cube",
    }))
  ) {
    return {
      error: `There's already a category at /category/${slug}.`,
      values,
    };
  }
  refresh();
  return { ok: true };
}

export async function editCategory(form: FormData) {
  await requireAdmin();
  const name = String(form.get("name") ?? "")
    .trim()
    .slice(0, 40);
  const icon = String(form.get("icon") ?? "cube");
  if (!name) return;
  await updateCategory(String(form.get("slug")), {
    name,
    icon: icon in categoryIcons ? icon : "cube",
  });
  refresh();
}

export async function reorderCategory(form: FormData) {
  await requireAdmin();
  await moveCategory(
    String(form.get("slug")),
    form.get("direction") === "up" ? -1 : 1,
  );
  refresh();
}

export async function removeCategory(
  form: FormData,
): Promise<{ error?: string }> {
  await requireAdmin();
  const inUse = await deleteCategory(String(form.get("slug")));
  if (inUse)
    return {
      error: `${inUse} ${inUse === 1 ? "product is" : "products are"} still in this category. Move them first.`,
    };
  refresh();
  return {};
}

// ---- Coupons ----

export type CouponFormState = {
  error?: string;
  fields?: Partial<
    Record<"code" | "value" | "min" | "maxUses" | "expires", string>
  >;
  ok?: boolean;
  values?: Record<string, string>; // what was typed, to refill the form after an error
};

export async function addCoupon(
  _: CouponFormState,
  form: FormData,
): Promise<CouponFormState> {
  await requireAdmin();
  const v = (k: string) => String(form.get(k) ?? "").trim();
  const fields: CouponFormState["fields"] = {};
  const values = Object.fromEntries(
    ["code", "kind", "value", "min", "maxUses", "expires", "once"].map((k) => [
      k,
      v(k),
    ]),
  );
  const code = normalizeCode(v("code"));
  if (!code) fields.code = "Enter a code, e.g. KARIBU10.";
  else if (!/^[A-Z0-9_-]{3,30}$/.test(code))
    fields.code = "Use 3–30 letters or numbers, e.g. KARIBU10.";
  const kind = v("kind") === "fixed" ? "fixed" : "percent";
  const value = Number(v("value"));
  if (!v("value")) fields.value = "Enter the discount amount.";
  else if (!Number.isInteger(value) || value < 1)
    fields.value = "Enter a whole number.";
  else if (kind === "percent" && value > 90)
    fields.value = "Keep percentage discounts at 90% or less.";
  const min = v("min") ? Number(v("min")) : 0;
  if (!Number.isInteger(min) || min < 0)
    fields.min = "Enter a whole number of shillings, or leave it empty.";
  const maxUses = v("maxUses") ? Number(v("maxUses")) : null;
  if (maxUses !== null && (!Number.isInteger(maxUses) || maxUses < 1))
    fields.maxUses = "Enter 1 or more, or leave it empty for no limit.";
  // The date input gives YYYY-MM-DD; the coupon works to the end of that day in Nairobi.
  const expires = v("expires")
    ? new Date(`${v("expires")}T23:59:59+03:00`)
    : null;
  if (expires && (Number.isNaN(expires.getTime()) || expires < new Date()))
    fields.expires = "Pick a date in the future, or leave it empty.";
  if (Object.keys(fields).length) return { fields, values };

  const created = await createCoupon({
    code,
    kind,
    value,
    min_subtotal: min,
    max_uses: maxUses,
    once_per_customer: form.get("once") === "on",
    expires_at: expires,
  });
  if (!created) return { fields: { code: `${code} already exists.` }, values };
  revalidatePath("/admin/coupons");
  return { ok: true };
}

export async function toggleCoupon(form: FormData) {
  await requireAdmin();
  await setCouponActive(
    String(form.get("code")),
    form.get("active") === "true",
  );
  revalidatePath("/admin/coupons");
}

export async function removeCoupon(form: FormData) {
  await requireAdmin();
  await deleteCoupon(String(form.get("code")));
  revalidatePath("/admin/coupons");
}

// ---- Reviews ----

export async function toggleReview(form: FormData) {
  await requireAdmin();
  await setReviewHidden(String(form.get("id")), form.get("hidden") === "true");
  refresh();
}

export async function removeReview(form: FormData) {
  await requireAdmin();
  await deleteReview(String(form.get("id")));
  refresh();
}

// ---- Marketing ----

export type CampaignFormState = {
  error?: string;
  fields?: Partial<Record<"subject" | "body" | "buttonUrl" | "testTo", string>>;
  sent?: string;
  values?: Record<string, string>; // refills the form: after errors and after a test send
};

export async function campaign(
  _: CampaignFormState,
  form: FormData,
): Promise<CampaignFormState> {
  await requireAdmin();
  const v = (k: string) => String(form.get(k) ?? "").trim();
  const fields: CampaignFormState["fields"] = {};
  const values = Object.fromEntries(
    ["subject", "body", "buttonLabel", "buttonUrl", "testTo"].map((k) => [
      k,
      v(k),
    ]),
  );
  const subject = v("subject").slice(0, 150);
  const body = v("body").slice(0, 10_000);
  if (!subject) fields.subject = "Enter a subject.";
  if (!body) fields.body = "Write the message.";
  const buttonUrl = v("buttonUrl");
  if (buttonUrl && !/^https:\/\//.test(buttonUrl))
    fields.buttonUrl = "Links must start with https://";
  const button = buttonUrl
    ? { label: v("buttonLabel") || "Shop now", url: buttonUrl }
    : undefined;
  const test = form.get("mode") === "test";
  const testTo = v("testTo");
  if (test && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(testTo))
    fields.testTo = "Enter the email address to send the test to.";
  if (Object.keys(fields).length) return { fields, values };

  // A mis-click can't email everyone twice in a row.
  if (!test) {
    const limit = await rateLimit("campaign-send", 1, 120);
    if (!limit.ok)
      return {
        error: `A campaign was just sent. Wait ${waitText(limit.retryAfter)} before sending another.`,
        values,
      };
  }
  try {
    if (test) {
      await sendCampaignTest(testTo, subject, body, button);
      return { sent: `Test sent to ${testTo}.`, values };
    }
    const n = await sendCampaign(subject, body, button);
    revalidatePath("/admin/marketing");
    return { sent: `Sent to ${n} ${n === 1 ? "subscriber" : "subscribers"}.` };
  } catch (e) {
    console.error("Campaign send failed", e);
    return {
      error:
        "Sending failed. Check RESEND_API_KEY and EMAIL_FROM, then try again.",
      values,
    };
  }
}
