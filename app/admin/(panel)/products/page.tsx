import type { Metadata } from "next";
import Link from "next/link";
import {
  IoAdd,
  IoCubeOutline,
  IoEyeOffOutline,
  IoEyeOutline,
} from "react-icons/io5";
import { ProductImage } from "@/components/ProductImage";
import { getProducts, type AdminProduct } from "@/lib/catalog";
import { getCategories } from "@/lib/categories";
import { formatPrice } from "@/lib/data";
import { databaseImageCount, usesObjectStorage } from "@/lib/storage";
import { moveImages, toggleActive, updateStock } from "../../actions";
import {
  ActiveFilters,
  link,
  tdClass,
  Th,
  theadClass,
  type Params,
} from "../../_components/table";
import { ConfirmAction } from "../../_components/Dialog";
import {
  buttonClass,
  Card,
  Empty,
  Notice,
  PageHeader,
  SearchForm,
} from "../../_components/ui";
import { badge, tone } from "@/lib/badge";

export const metadata: Metadata = { title: "Products" };

const LOW = 5;

const stockFilters: Record<
  string,
  { label: string; test: (p: AdminProduct) => boolean }
> = {
  in: { label: "In stock", test: (p) => p.stock > LOW },
  low: { label: "Low stock", test: (p) => p.stock > 0 && p.stock <= LOW },
  out: { label: "Sold out", test: (p) => p.stock === 0 },
};
const visibility: Record<
  string,
  { label: string; test: (p: AdminProduct) => boolean }
> = {
  active: { label: "In store", test: (p) => p.active },
  hidden: { label: "Hidden", test: (p) => !p.active },
};
const sorts: Record<string, (a: AdminProduct, b: AdminProduct) => number> = {
  name: (a, b) => a.name.localeCompare(b.name),
  price: (a, b) => a.price - b.price,
  stock: (a, b) => a.stock - b.stock,
};

type Props = { searchParams: Promise<Params> };

export default async function ProductsPage({ searchParams }: Props) {
  const { saved, deleted, moved, ...view } = await searchParams;
  const { q, category, stock, visible, sort, dir } = view;
  const [products, categories, dbImages] = await Promise.all([
    getProducts({ all: true }),
    getCategories(),
    usesObjectStorage() ? databaseImageCount() : 0,
  ]);
  const categoryName = (slug: string) =>
    categories.find((c) => c.slug === slug)?.name ?? slug;
  const needle = q?.trim().toLowerCase();
  const shown = products.filter(
    (p) =>
      (!needle ||
        p.name.toLowerCase().includes(needle) ||
        p.slug.includes(needle)) &&
      (!category || p.category === category) &&
      (!stockFilters[stock ?? ""] || stockFilters[stock!].test(p)) &&
      (!visibility[visible ?? ""] || visibility[visible!].test(p)),
  );
  if (sort && sorts[sort])
    shown.sort((a, b) => sorts[sort](a, b) * (dir === "asc" ? 1 : -1));
  const savedName = saved && products.find((p) => p.slug === saved)?.name;

  const base = "/admin/products";
  const count = (test: (p: AdminProduct) => boolean) =>
    products.filter(test).length;
  const chips = [
    category && {
      label: `Category: ${categoryName(category)}`,
      clear: link(base, view, { category: undefined }),
    },
    stockFilters[stock ?? ""] && {
      label: `Stock: ${stockFilters[stock!].label}`,
      clear: link(base, view, { stock: undefined }),
    },
    visibility[visible ?? ""] && {
      label: visibility[visible!].label,
      clear: link(base, view, { visible: undefined }),
    },
  ].filter((c): c is { label: string; clear: string } => !!c);
  const sortBy = (key: string, firstDir?: "asc" | "desc") => ({
    key,
    current: sort ?? "",
    dir: (dir === "asc" ? "asc" : "desc") as "asc" | "desc",
    firstDir,
  });

  return (
    <>
      <PageHeader
        title="Products"
        description={`${products.length} products · ${count((p) => p.active)} in store`}
      >
        <Link href="/admin/products/new" className={buttonClass.primary}>
          <IoAdd className="h-4 w-4" aria-hidden /> Add product
        </Link>
      </PageHeader>

      {savedName && (
        <Notice>
          Saved <strong>{savedName}</strong>.{" "}
          <Link
            href={`/product/${saved}`}
            target="_blank"
            className="font-medium underline"
          >
            View in store
          </Link>
        </Notice>
      )}
      {deleted && <Notice>Product deleted.</Notice>}
      {moved && (
        <Notice>
          Moved {moved} {moved === "1" ? "photo" : "photos"} to storage.
        </Notice>
      )}
      {dbImages > 0 && (
        <form
          action={moveImages}
          className="flex flex-col gap-3 rounded-lg border border-neutral-200 bg-white px-5 py-3 text-sm sm:flex-row sm:items-center sm:justify-between"
        >
          <p className="text-neutral-700">
            {dbImages} product {dbImages === 1 ? "photo is" : "photos are"}{" "}
            still stored in the database. Move them to Supabase Storage so pages
            load faster.
          </p>
          <button className={`${buttonClass.secondary} shrink-0`}>
            Move {Math.min(dbImages, 20)} now
          </button>
        </form>
      )}

      <div className="flex flex-col gap-3">
        <SearchForm
          placeholder="Search products"
          q={q}
          keep={{ ...view, q: undefined }}
        />
        <ActiveFilters items={chips} clearAll={link(base, { q })} />
      </div>

      <Card flush>
        {shown.length ? (
          <div className="overflow-x-auto rounded-xl">
            <table className="w-full min-w-[820px] text-sm">
              <thead className={theadClass}>
                <tr>
                  <Th
                    label="Product"
                    base={base}
                    params={view}
                    sort={sortBy("name", "asc")}
                  />
                  <Th
                    label="Category"
                    base={base}
                    params={view}
                    filter={{
                      param: "category",
                      options: [
                        { label: "All categories" },
                        ...categories.map((c) => ({
                          value: c.slug,
                          label: c.name,
                          count: count((p) => p.category === c.slug),
                        })),
                      ],
                    }}
                  />
                  <Th
                    label="Price"
                    align="right"
                    base={base}
                    params={view}
                    sort={sortBy("price")}
                  />
                  <Th
                    label="Stock"
                    base={base}
                    params={view}
                    sort={sortBy("stock", "asc")}
                    filter={{
                      param: "stock",
                      options: [
                        { label: "Any stock" },
                        ...Object.entries(stockFilters).map(([value, f]) => ({
                          value,
                          label: f.label,
                          count: count(f.test),
                        })),
                      ],
                    }}
                  />
                  <Th
                    label="Visibility"
                    base={base}
                    params={view}
                    filter={{
                      param: "visible",
                      options: [
                        { label: "All" },
                        ...Object.entries(visibility).map(([value, f]) => ({
                          value,
                          label: f.label,
                          count: count(f.test),
                        })),
                      ],
                    }}
                  />
                  <Th label="Actions" align="right" base={base} params={view} />
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {shown.map((p) => (
                  <tr
                    key={p.slug}
                    className={`hover:bg-neutral-50 ${p.active ? "" : "text-neutral-500"}`}
                  >
                    <td className={tdClass}>
                      <div className="flex items-center gap-3">
                        <div
                          className={`relative h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-neutral-100 ${p.active ? "" : "opacity-50"}`}
                        >
                          <ProductImage product={p} sizes="44px" size="sm" />
                        </div>
                        <div className="min-w-0">
                          <Link
                            href={`/admin/products/${p.slug}`}
                            className="font-medium hover:underline"
                          >
                            {p.name}
                          </Link>
                          <p className="text-xs text-neutral-500">
                            {p.variants
                              ? `${p.variants.length} options`
                              : "No options"}
                            {p.tags?.map((t) => (
                              <span
                                key={t}
                                className={`ml-1.5 ${badge} ${tone.neutral}`}
                              >
                                {t.replace("-", " ")}
                              </span>
                            ))}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className={tdClass}>{categoryName(p.category)}</td>
                    <td className={`${tdClass} text-right tabular-nums`}>
                      <p className="font-medium">{formatPrice(p.price)}</p>
                      {p.oldPrice && (
                        <p className="text-xs text-neutral-400 line-through">
                          {formatPrice(p.oldPrice)}
                        </p>
                      )}
                    </td>
                    <td className={tdClass}>
                      <form
                        action={updateStock}
                        className="flex items-center gap-1.5"
                      >
                        <input type="hidden" name="slug" value={p.slug} />
                        <input
                          type="number"
                          name="stock"
                          min={0}
                          defaultValue={p.stock}
                          aria-label={`Stock for ${p.name}`}
                          aria-describedby={
                            p.stock <= LOW ? `stock-${p.slug}` : undefined
                          }
                          className="w-20 rounded-lg border border-neutral-300 px-2 py-1.5 text-sm tabular-nums outline-none transition focus:border-accent focus:ring-4 focus:ring-accent/10"
                        />
                        <button className="rounded-lg px-2 py-1.5 text-xs font-medium text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900">
                          Save
                        </button>
                      </form>
                      {p.stock <= LOW && (
                        <p
                          id={`stock-${p.slug}`}
                          className="mt-1 flex items-center gap-1.5 text-xs text-neutral-500"
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${p.stock === 0 ? "bg-red-500" : "bg-amber-500"}`}
                            aria-hidden
                          />
                          {p.stock === 0 ? "Out of stock" : "Low stock"}
                        </p>
                      )}
                    </td>
                    <td className={tdClass}>
                      {p.active ? (
                        <ConfirmAction
                          action={toggleActive}
                          fields={{ slug: p.slug, active: "false" }}
                          label={`${p.name} is in store. Hide it`}
                          className={`${badge} ${tone.green} transition hover:bg-emerald-100`}
                          confirm={{
                            kind: "hide",
                            title: `Hide “${p.name}” from the store?`,
                            description:
                              "Customers won't be able to find or buy it until you show it again. Nothing is deleted.",
                            confirmLabel: "Hide product",
                          }}
                        >
                          <IoEyeOutline className="h-3.5 w-3.5" aria-hidden />{" "}
                          In store
                        </ConfirmAction>
                      ) : (
                        // Showing a product is harmless, so it happens straight away.
                        <form action={toggleActive}>
                          <input type="hidden" name="slug" value={p.slug} />
                          <input type="hidden" name="active" value="true" />
                          <button
                            aria-label={`${p.name} is hidden. Show it in the store`}
                            className={`${badge} ${tone.neutral} transition hover:bg-neutral-100`}
                          >
                            <IoEyeOffOutline
                              className="h-3.5 w-3.5"
                              aria-hidden
                            />{" "}
                            Hidden
                          </button>
                        </form>
                      )}
                    </td>
                    <td className={`${tdClass} text-right`}>
                      <Link
                        href={`/admin/products/${p.slug}`}
                        className={`${buttonClass.secondary} px-3 py-1.5 text-xs`}
                      >
                        Edit
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty icon={IoCubeOutline}>
            {products.length ? (
              "No products match these filters."
            ) : (
              <>
                No products yet.{" "}
                <Link
                  href="/admin/products/new"
                  className="font-medium text-neutral-900 underline"
                >
                  Add your first product
                </Link>
                .
              </>
            )}
          </Empty>
        )}
      </Card>
    </>
  );
}
