"use client";

import Link from "next/link";
import { useActionState, useState, useTransition } from "react";
import { IoArrowDown, IoArrowUp, IoTrashOutline } from "react-icons/io5";
import { CategoryIcon, categoryIcons } from "@/components/CategoryIcon";
import type { Category } from "@/lib/categories";
import {
  addCategory,
  editCategory,
  removeCategory,
  reorderCategory,
  type CategoryFormState,
} from "../actions";
import { ConfirmDialog } from "./Dialog";
import { buttonClass, inputClass } from "./ui";

function IconSelect({
  value,
  onChange,
  id,
}: {
  value: string;
  onChange: (v: string) => void;
  id: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-neutral-100 text-neutral-700">
        <CategoryIcon icon={value} className="h-5 w-5" />
      </span>
      <select
        id={id}
        name="icon"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={inputClass}
      >
        {Object.entries(categoryIcons).map(([key, { label }]) => (
          <option key={key} value={key}>
            {label}
          </option>
        ))}
      </select>
    </div>
  );
}

export function AddCategoryForm() {
  const [state, action, pending] = useActionState<CategoryFormState, FormData>(
    addCategory,
    {},
  );
  // Keyed by the response: a success starts empty, an error comes back with what was typed.
  return (
    <AddCategoryFields
      key={JSON.stringify(state)}
      state={state}
      action={action}
      pending={pending}
    />
  );
}

function AddCategoryFields({
  state,
  action,
  pending,
}: {
  state: CategoryFormState;
  action: (f: FormData) => void;
  pending: boolean;
}) {
  const [icon, setIcon] = useState(state.values?.icon ?? "cube");
  return (
    <form
      action={action}
      noValidate // the server checks the name and returns an inline error
      className="grid gap-3 sm:grid-cols-[1fr_200px_auto] sm:items-end"
    >
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Name
        <input
          name="name"
          required
          maxLength={40}
          defaultValue={state.values?.name}
          placeholder="e.g. Baby & Kids"
          aria-invalid={!!state.error}
          className={inputClass}
        />
      </label>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="new-icon" className="text-sm font-medium">
          Icon
        </label>
        <IconSelect id="new-icon" value={icon} onChange={setIcon} />
      </div>
      <button disabled={pending} className={buttonClass.primary}>
        {pending ? "Adding…" : "Add"}
      </button>
      {state.error && (
        <p role="alert" className="text-sm text-red-600 sm:col-span-3">
          {state.error}
        </p>
      )}
      {state.ok && (
        <p role="status" className="text-sm text-emerald-700 sm:col-span-3">
          Category added. It&apos;s at the end of the list.
        </p>
      )}
    </form>
  );
}

export function CategoryRow({
  category: c,
  products,
  first,
  last,
}: {
  category: Category;
  products: number;
  first: boolean;
  last: boolean;
}) {
  const [icon, setIcon] = useState(c.icon);
  const [name, setName] = useState(c.name);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  const changed = name.trim() !== c.name || icon !== c.icon;

  const run = (
    fn: (f: FormData) => Promise<unknown>,
    fields: Record<string, string>,
  ) =>
    start(async () => {
      const f = new FormData();
      for (const [k, v] of Object.entries(fields)) f.set(k, v);
      const r = (await fn(f)) as { error?: string } | undefined;
      setError(r?.error);
      setConfirming(false);
    });

  return (
    <li className="flex flex-col gap-2 px-5 py-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex flex-col">
          <button
            type="button"
            disabled={first || pending}
            onClick={() =>
              run(reorderCategory, { slug: c.slug, direction: "up" })
            }
            aria-label={`Move ${c.name} up`}
            className="rounded p-0.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-900 disabled:opacity-30"
          >
            <IoArrowUp className="h-4 w-4" aria-hidden />
          </button>
          <button
            type="button"
            disabled={last || pending}
            onClick={() =>
              run(reorderCategory, { slug: c.slug, direction: "down" })
            }
            aria-label={`Move ${c.name} down`}
            className="rounded p-0.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-900 disabled:opacity-30"
          >
            <IoArrowDown className="h-4 w-4" aria-hidden />
          </button>
        </div>
        <div className="w-48">
          <label htmlFor={`icon-${c.slug}`} className="sr-only">
            Icon for {c.name}
          </label>
          <IconSelect id={`icon-${c.slug}`} value={icon} onChange={setIcon} />
        </div>
        <div className="min-w-40 flex-1">
          <label htmlFor={`name-${c.slug}`} className="sr-only">
            Name
          </label>
          <input
            id={`name-${c.slug}`}
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={40}
            className={inputClass}
          />
        </div>
        <Link
          href={`/admin/products?category=${c.slug}`}
          className="w-24 text-sm text-neutral-500 hover:text-neutral-900 hover:underline"
        >
          {products} {products === 1 ? "product" : "products"}
        </Link>
        <div className="ml-auto flex gap-2">
          <button
            type="button"
            disabled={!changed || pending || !name.trim()}
            onClick={() => run(editCategory, { slug: c.slug, name, icon })}
            className={`${buttonClass.secondary} px-3 py-1.5 text-xs`}
          >
            Save
          </button>
          <button
            type="button"
            onClick={() => setConfirming(true)}
            aria-label={`Delete ${c.name}`}
            className="grid h-8 w-8 place-items-center rounded-lg text-neutral-400 hover:bg-red-50 hover:text-red-600"
          >
            <IoTrashOutline className="h-4 w-4" aria-hidden />
          </button>
        </div>
      </div>
      <p className="pl-8 text-xs text-neutral-400">/category/{c.slug}</p>
      {error && (
        <p role="alert" className="pl-8 text-sm text-red-600">
          {error}
        </p>
      )}
      <ConfirmDialog
        open={confirming}
        pending={pending}
        onClose={() => setConfirming(false)}
        onConfirm={() => run(removeCategory, { slug: c.slug })}
        kind="delete"
        title={`Delete ${c.name}?`}
        description={
          products
            ? `${products} ${products === 1 ? "product is" : "products are"} in it. Move them to another category first.`
            : "It has no products. Its page will stop working."
        }
        confirmLabel="Delete category"
      />
    </li>
  );
}
