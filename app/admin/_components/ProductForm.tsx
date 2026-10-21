"use client";

import Link from "next/link";
import {
  startTransition,
  useActionState,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  IoCloudUploadOutline,
  IoImageOutline,
  IoTrashOutline,
} from "react-icons/io5";
import type { AdminProduct } from "@/lib/catalog";
import type { Category } from "@/lib/categories";
import { productTags } from "@/lib/data";
import { saveProduct, type ProductFormState } from "../actions";
import { GrowTextarea } from "@/components/GrowTextarea";
import { buttonClass, inputClass } from "./ui";

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_-]+/g, "-")
    .slice(0, 60)
    .replace(/-$/, "");

function Field({
  label,
  error,
  hint,
  children,
  htmlFor,
}: {
  label: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
  htmlFor: string;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-sm font-medium">
        {label}
      </label>
      {children}
      {(error || hint) && (
        <p
          id={`${htmlFor}-msg`}
          role={error ? "alert" : undefined}
          className={`text-xs ${error ? "text-red-600" : "text-neutral-500"}`}
        >
          {error ?? hint}
        </p>
      )}
    </div>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-4 rounded-xl border border-neutral-200 bg-white p-5">
      <h2 className="text-sm font-semibold">{title}</h2>
      {children}
    </section>
  );
}

export function ProductForm({
  product,
  categories,
}: {
  product?: AdminProduct;
  categories: Category[];
}) {
  const [state, action, pending] = useActionState<ProductFormState, FormData>(
    saveProduct,
    {},
  );
  const f = state.fields ?? {};
  const [name, setName] = useState(product?.name ?? "");
  const [slug, setSlug] = useState(product?.slug ?? "");
  const [slugEdited, setSlugEdited] = useState(false);
  const [imageUrl, setImageUrl] = useState(product?.image ?? "");
  const [preview, setPreview] = useState<string>();
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );

  // Focus the first field the server rejected.
  useEffect(() => {
    const first = Object.keys(f)[0];
    if (first)
      document
        .querySelector<HTMLElement>(
          `[name="${first === "image" ? "imageUrl" : first}"]`,
        )
        ?.focus();
  }, [state]); // eslint-disable-line react-hooks/exhaustive-deps

  const shownImage = preview ?? imageUrl;
  const err = (k: keyof NonNullable<ProductFormState["fields"]>) => ({
    "aria-invalid": !!f[k],
    "aria-describedby": f[k] ? `${k}-msg` : undefined,
  });

  return (
    <form
      // Submitted by hand rather than via `action` so React doesn't clear the
      // fields when the server sends back validation errors.
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => action(data));
      }}
      noValidate // the server checks every field and returns inline errors
      className="grid gap-6 lg:grid-cols-[1fr_320px] lg:items-start"
    >
      {product && <input type="hidden" name="original" value={product.slug} />}

      <div className="flex flex-col gap-6">
        {state.error && (
          <p
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {state.error}
          </p>
        )}

        <Section title="Details">
          <Field label="Name" htmlFor="name" error={f.name}>
            <input
              id="name"
              name="name"
              required
              maxLength={120}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (!product && !slugEdited) setSlug(slugify(e.target.value));
              }}
              placeholder="e.g. Stainless Kettle 1.8L"
              className={inputClass}
              {...err("name")}
            />
          </Field>
          <Field
            label="URL name"
            htmlFor="slug"
            error={f.slug}
            hint={
              product
                ? "Can't be changed after creating, so old links and orders keep working."
                : `Shown in the link: /product/${slug || "…"}`
            }
          >
            <input
              id="slug"
              name="slug"
              value={slug}
              readOnly={!!product}
              onChange={(e) => {
                setSlug(e.target.value);
                setSlugEdited(true);
              }}
              onBlur={() => setSlug(slugify(slug))}
              className={`${inputClass} font-mono read-only:bg-neutral-50 read-only:text-neutral-500`}
              {...err("slug")}
            />
          </Field>
          <Field
            label="Description"
            htmlFor="description"
            hint="Optional. Shown on the product page."
          >
            <GrowTextarea
              id="description"
              name="description"
              rows={5}
              maxLength={4000}
              defaultValue={product?.description}
              className={inputClass}
            />
          </Field>
        </Section>

        <Section title="Pricing">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Price (KES)" htmlFor="price" error={f.price}>
              <input
                id="price"
                name="price"
                inputMode="numeric"
                required
                defaultValue={product?.price}
                placeholder="1500"
                className={inputClass}
                {...err("price")}
              />
            </Field>
            <Field
              label="Was price (KES)"
              htmlFor="oldPrice"
              error={f.oldPrice}
              hint="Optional. Shows a discount badge and puts it in Deals."
            >
              <input
                id="oldPrice"
                name="oldPrice"
                inputMode="numeric"
                defaultValue={product?.oldPrice}
                placeholder="2000"
                className={inputClass}
                {...err("oldPrice")}
              />
            </Field>
          </div>
        </Section>

        <Section title="Inventory & options">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Stock"
              htmlFor="stock"
              error={f.stock}
              hint="Goes down automatically when orders are paid."
            >
              <input
                id="stock"
                name="stock"
                type="number"
                min={0}
                required
                defaultValue={product?.stock ?? 0}
                className={inputClass}
                {...err("stock")}
              />
            </Field>
            <Field
              label="Options"
              htmlFor="variants"
              hint="Optional. Comma-separated sizes or colours, e.g. Small, Medium, Large"
            >
              <GrowTextarea
                id="variants"
                name="variants"
                singleLine
                defaultValue={product?.variants?.join(", ")}
                className={inputClass}
              />
            </Field>
          </div>
        </Section>
      </div>

      <div className="flex flex-col gap-6">
        <Section title="Visibility">
          <label className="flex items-start gap-3 text-sm">
            <input
              type="checkbox"
              name="active"
              defaultChecked={product?.active ?? true}
              className="mt-0.5 h-4 w-4 accent-neutral-900"
            />
            <span>
              <span className="font-medium">Show in store</span>
              <span className="block text-xs text-neutral-500">
                Hidden products can&apos;t be found or bought.
              </span>
            </span>
          </label>
        </Section>

        <Section title="Photo">
          <div className="relative grid aspect-square place-items-center overflow-hidden rounded-lg border border-dashed border-neutral-300 bg-neutral-50">
            {shownImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={shownImage}
                alt="Product photo preview"
                className="absolute inset-0 h-full w-full object-cover"
              />
            ) : (
              <div className="flex flex-col items-center gap-1 text-neutral-400">
                <IoImageOutline className="h-10 w-10" aria-hidden />
                <span className="text-xs">No photo</span>
              </div>
            )}
          </div>
          <input
            ref={fileRef}
            id="imageFile"
            name="imageFile"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              setPreview(file ? URL.createObjectURL(file) : undefined);
            }}
          />
          <div className="flex gap-2">
            <label
              htmlFor="imageFile"
              className={`${buttonClass.secondary} flex-1 cursor-pointer`}
            >
              <IoCloudUploadOutline className="h-4 w-4" aria-hidden />{" "}
              {shownImage ? "Replace" : "Upload"}
            </label>
            {shownImage && (
              <button
                type="button"
                onClick={() => {
                  setPreview(undefined);
                  setImageUrl("");
                  if (fileRef.current) fileRef.current.value = "";
                }}
                className={buttonClass.danger}
                aria-label="Remove photo"
              >
                <IoTrashOutline className="h-4 w-4" aria-hidden />
              </button>
            )}
          </div>
          <Field
            label="Or paste an image link"
            htmlFor="imageUrl"
            error={f.image}
            hint="JPG, PNG or WebP, up to 4MB. Square photos look best."
          >
            <GrowTextarea
              id="imageUrl"
              name="imageUrl"
              singleLine
              value={imageUrl}
              onChange={(e) =>
                setImageUrl(e.target.value.replace(/\s*\n\s*/g, ""))
              }
              placeholder="https://…"
              className={`${inputClass} break-all`}
              {...err("image")}
            />
          </Field>
        </Section>

        <Section title="Organisation">
          <Field label="Category" htmlFor="category" error={f.category}>
            <select
              id="category"
              name="category"
              required
              defaultValue={product?.category ?? ""}
              className={inputClass}
              {...err("category")}
            >
              <option value="" disabled>
                Choose a category
              </option>
              {categories.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
            <Link
              href="/admin/categories"
              className="w-fit text-xs text-neutral-500 hover:text-neutral-900 hover:underline"
            >
              Manage categories
            </Link>
          </Field>
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1.5 text-sm font-medium">Labels</legend>
            {productTags.map((t) => (
              <label key={t.key} className="flex items-center gap-3 text-sm">
                <input
                  type="checkbox"
                  name={`tag:${t.key}`}
                  defaultChecked={product?.tags?.includes(t.key)}
                  className="h-4 w-4 accent-neutral-900"
                />
                {t.label}
              </label>
            ))}
          </fieldset>
        </Section>
      </div>

      <div className="sticky bottom-0 z-10 flex items-center justify-end gap-2 border-t border-neutral-200 bg-white py-4 lg:col-span-2">
        <Link href="/admin/products" className={buttonClass.secondary}>
          Cancel
        </Link>
        <button disabled={pending} className={buttonClass.primary}>
          {pending ? "Saving…" : product ? "Save changes" : "Add product"}
        </button>
      </div>
    </form>
  );
}
