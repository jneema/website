import type { Metadata } from "next";
import { categoryCounts, getCategories } from "@/lib/categories";
import {
  AddCategoryForm,
  CategoryRow,
} from "../../_components/CategoryManager";
import { Card, PageHeader } from "../../_components/ui";

export const metadata: Metadata = { title: "Categories" };

export default async function CategoriesPage() {
  const [categories, counts] = await Promise.all([
    getCategories(),
    categoryCounts(),
  ]);
  return (
    <>
      <PageHeader
        title="Categories"
        description="Shown in the store menu, footer and home page, in this order."
      />
      <Card title="Add a category">
        <AddCategoryForm />
      </Card>
      <Card flush>
        <ul className="divide-y divide-neutral-100">
          {categories.map((c, i) => (
            <CategoryRow
              key={c.slug}
              category={c}
              products={counts[c.slug] ?? 0}
              first={i === 0}
              last={i === categories.length - 1}
            />
          ))}
        </ul>
      </Card>
    </>
  );
}
