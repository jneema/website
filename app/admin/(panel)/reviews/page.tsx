import type { Metadata } from "next";
import Link from "next/link";
import { IoChatbubbleEllipsesOutline } from "react-icons/io5";
import { Stars } from "@/components/Stars";
import { badge, tone } from "@/lib/badge";
import { listReviews } from "@/lib/reviews";
import { removeReview, toggleReview } from "../../actions";
import { ConfirmAction } from "../../_components/Dialog";
import { fmtDate } from "../../_components/format";
import {
  buttonClass,
  Card,
  Empty,
  PageHeader,
  Tabs,
} from "../../_components/ui";

export const metadata: Metadata = { title: "Reviews" };

type Props = { searchParams: Promise<{ show?: string; rating?: string }> };

export default async function ReviewsPage({ searchParams }: Props) {
  const { show, rating } = await searchParams;
  const stars =
    Number(rating) >= 1 && Number(rating) <= 5 ? Number(rating) : undefined;
  const reviews = await listReviews({
    hidden: show === "hidden" ? true : show === "visible" ? false : undefined,
    rating: stars,
  });
  const href = (s?: string, r?: number) =>
    `/admin/reviews${s || r ? "?" : ""}${new URLSearchParams({ ...(s && { show: s }), ...(r && { rating: String(r) }) })}`;

  return (
    <>
      <PageHeader
        title="Reviews"
        description="From customers who bought the product. Hide anything abusive or off-topic."
      >
        <Tabs
          label="Show"
          items={[
            { href: href(undefined, stars), label: "All", active: !show },
            {
              href: href("visible", stars),
              label: "Visible",
              active: show === "visible",
            },
            {
              href: href("hidden", stars),
              label: "Hidden",
              active: show === "hidden",
            },
          ]}
        />
      </PageHeader>
      <Tabs
        label="Rating"
        items={[
          { href: href(show), label: "Any rating", active: !stars },
          ...[5, 4, 3, 2, 1].map((n) => ({
            href: href(show, n),
            label: `${n}★`,
            active: stars === n,
          })),
        ]}
      />
      <Card flush>
        {reviews.length ? (
          <ul className="divide-y divide-neutral-100">
            {reviews.map((r) => (
              <li
                key={r.id}
                className={`flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-start sm:justify-between ${r.hidden ? "bg-neutral-50/70" : ""}`}
              >
                <div className="flex min-w-0 flex-col gap-1.5">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                    <Stars value={r.rating} />
                    <Link
                      href={`/admin/products/${r.product_slug}`}
                      className="font-medium hover:underline"
                    >
                      {r.product_name ?? r.product_slug}
                    </Link>
                    {r.hidden && (
                      <span className={`${badge} ${tone.neutral}`}>Hidden</span>
                    )}
                  </div>
                  {r.body && (
                    <p className="whitespace-pre-line text-sm text-neutral-700">
                      {r.body}
                    </p>
                  )}
                  <p className="text-xs text-neutral-500">
                    {r.author}
                    {r.email && ` · ${r.email}`} · {fmtDate(r.created_at)}
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <form action={toggleReview}>
                    <input type="hidden" name="id" value={r.id} />
                    <input
                      type="hidden"
                      name="hidden"
                      value={String(!r.hidden)}
                    />
                    <button
                      className={`${buttonClass.secondary} px-3 py-1.5 text-xs`}
                    >
                      {r.hidden ? "Show" : "Hide"}
                    </button>
                  </form>
                  <ConfirmAction
                    action={removeReview}
                    fields={{ id: r.id }}
                    confirm={{
                      kind: "delete",
                      title: "Delete this review?",
                      description:
                        "It's removed for good. Hiding it instead keeps a record.",
                      confirmLabel: "Delete",
                    }}
                    className={`${buttonClass.danger} px-3 py-1.5 text-xs`}
                  >
                    Delete
                  </ConfirmAction>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <Empty icon={IoChatbubbleEllipsesOutline}>
            {show || stars
              ? "No reviews match."
              : "No reviews yet. Customers get a review link when their order is delivered."}
          </Empty>
        )}
      </Card>
    </>
  );
}
