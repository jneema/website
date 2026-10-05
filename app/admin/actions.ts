"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { checkCredentials, COOKIE, requireAdmin, sessionToken } from "@/lib/admin";
import {
  createProduct,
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
import { getCategory, productTags } from "@/lib/data";
import { setStatus, statuses, type OrderStatus } from "@/lib/orders";

export async function login(form: FormData) {
  if (!checkCredentials(String(form.get("username") ?? "").trim(), String(form.get("password") ?? ""))) redirect("/admin/login?error=1");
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

export async function updateStatus(form: FormData) {
  await requireAdmin();
  const status = String(form.get("status")) as OrderStatus;
  if (!statuses.includes(status)) return;
  await setStatus(String(form.get("id")), status);
  refresh();
}

export type ProductFormState = {
  error?: string;
  fields?: Partial<Record<"name" | "slug" | "price" | "oldPrice" | "stock" | "category" | "image", string>>;
};

export async function saveProduct(_: ProductFormState, form: FormData): Promise<ProductFormState> {
  await requireAdmin();
  const v = (k: string) => String(form.get(k) ?? "").trim();
  const editing = v("original");
  const fields: ProductFormState["fields"] = {};

  const name = v("name");
  if (!name) fields.name = "Enter a product name.";
  else if (name.length > 120) fields.name = "Keep the name under 120 characters.";

  const slug = editing || slugify(v("slug") || name);
  if (!editing && !slug) fields.slug = "Enter a URL name using letters or numbers.";

  const whole = (k: string) => (v(k) === "" ? undefined : /^\d+$/.test(v(k)) ? Number(v(k)) : NaN);
  const price = whole("price");
  if (price === undefined) fields.price = "Enter a price.";
  else if (Number.isNaN(price) || price < 1) fields.price = "Enter a whole number of shillings, e.g. 1500.";
  const oldPrice = whole("oldPrice");
  if (Number.isNaN(oldPrice)) fields.oldPrice = "Enter a whole number, or leave it empty.";
  else if (oldPrice !== undefined && price && oldPrice <= price) fields.oldPrice = "Should be higher than the price, or leave it empty.";
  const stock = whole("stock") ?? 0;
  if (Number.isNaN(stock)) fields.stock = "Enter a whole number, 0 or more.";

  const category = v("category");
  if (!getCategory(category)) fields.category = "Choose a category.";

  let image = v("imageUrl") || undefined;
  if (image && !/^(https:\/\/|\/api\/images\/)/.test(image)) fields.image = "Image links must start with https://";
  const file = form.get("imageFile");
  if (file instanceof File && file.size > 0) {
    if (!imageTypes.includes(file.type)) fields.image = "Upload a JPG, PNG, WebP, AVIF or GIF.";
    else if (file.size > MAX_IMAGE_BYTES) fields.image = "Photo is over 4MB. Try a smaller one.";
  }

  if (Object.keys(fields).length) return { fields };

  if (file instanceof File && file.size > 0) image = await saveImage(file);

  const product: ProductInput = {
    name,
    description: v("description").slice(0, 4000) || undefined,
    price: price!,
    oldPrice,
    category,
    image,
    variants: [...new Set(v("variants").split(",").map((s) => s.trim()).filter(Boolean))].slice(0, 30),
    stock,
    tags: productTags.map((t) => t.key).filter((k) => form.get(`tag:${k}`)),
    active: form.get("active") === "on",
  };

  if (editing) {
    if (!(await getProduct(editing, { all: true }))) return { error: "This product was deleted. Go back to the product list." };
    await updateProduct(editing, product);
  } else if (!(await createProduct(slug, product))) {
    return { fields: { slug: `"${slug}" is already used by another product. Choose a different URL name.` } };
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
  await deleteProduct(String(form.get("slug")));
  refresh();
  redirect("/admin/products?deleted=1");
}
