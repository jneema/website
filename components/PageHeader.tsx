import { Breadcrumbs } from "./Breadcrumbs";

type Props = {
  title: string;
  count?: number;
  crumbs: { label: string; href?: string }[];
  children?: React.ReactNode; // right-side controls, e.g. <SortBar>
};

export function PageHeader({ title, count, crumbs, children }: Props) {
  return (
    <div className="flex flex-col gap-4">
      <Breadcrumbs items={crumbs} />
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            {title}
          </h1>
          {count !== undefined && (
            <p className="mt-1 text-sm text-neutral-500">
              {count} {count === 1 ? "product" : "products"}
            </p>
          )}
        </div>
        {children}
      </div>
    </div>
  );
}
