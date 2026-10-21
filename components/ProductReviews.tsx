import Link from "next/link";
import { IoCheckmarkCircle, IoStarOutline } from "react-icons/io5";
import { getCustomer } from "@/lib/customers";
import type { Product } from "@/lib/data";
import { hasBought } from "@/lib/orders";
import { productReviews, reviewBy } from "@/lib/reviews";
import { ReviewForm } from "./ReviewForm";
import { Stars } from "./Stars";

// Ratings summary, reviews and (for customers who bought it) the review form.
export async function ProductReviews({ product }: { product: Product }) {
  const customer = await getCustomer();
  const [reviews, mine, bought] = await Promise.all([
    productReviews(product.slug),
    customer ? reviewBy(customer.id, product.slug) : undefined,
    customer ? hasBought(customer.id, product.slug) : false,
  ]);
  const count = reviews.length;
  const average = count ? reviews.reduce((s, r) => s + r.rating, 0) / count : 0;

  // Who can write a review, shown under the summary (or the empty state).
  const action = !customer ? (
    <p className="text-sm text-neutral-600">
      Bought this?{" "}
      <Link
        href={`/account/login?next=${encodeURIComponent(`/product/${product.slug}#reviews`)}`}
        className="font-semibold text-accent hover:underline"
      >
        Sign in
      </Link>{" "}
      to review it.
    </p>
  ) : bought ? (
    <ReviewForm
      slug={product.slug}
      defaultName={mine?.author ?? customer.name ?? ""}
      existing={mine ? { rating: mine.rating, body: mine.body ?? "" } : undefined}
    />
  ) : (
    <p className="text-sm text-neutral-500">
      Only customers who bought this product can review it.
    </p>
  );

  return (
    <section
      id="reviews"
      tabIndex={-1}
      className="flex scroll-mt-40 flex-col gap-6 border-t border-neutral-200 pt-10 outline-none"
    >
      <h2 className="text-xl font-semibold sm:text-2xl">Customer reviews</h2>

      {/* One structure for both states, so the review form keeps its "thanks"
          message when the first review turns the empty state into a summary. */}
      <div
        className={
          count
            ? "grid gap-6 lg:grid-cols-[340px_1fr] lg:items-start"
            : "max-w-xl"
        }
      >
        <aside className="flex flex-col gap-5 rounded-2xl border border-neutral-200 bg-white p-6">
          {count ? (
            <div className="flex flex-col gap-5">
              <div className="flex items-center gap-4">
                <span className="text-5xl font-bold tracking-tight">
                  {average.toFixed(1)}
                </span>
                <div className="flex flex-col gap-1">
                  <Stars value={average} className="h-5 w-5" />
                  <p className="text-sm text-neutral-500">
                    Based on {count} {count === 1 ? "review" : "reviews"}
                  </p>
                </div>
              </div>
              <ul
                className="flex flex-col gap-2 text-sm"
                aria-label="Ratings breakdown"
              >
                {[5, 4, 3, 2, 1].map((n) => {
                  const k = reviews.filter((r) => r.rating === n).length;
                  return (
                    <li key={n} className="flex items-center gap-3">
                      <span className="w-3 text-right tabular-nums text-neutral-600">
                        {n}
                      </span>
                      <span className="sr-only">stars:</span>
                      <span className="h-2 flex-1 overflow-hidden rounded-full bg-neutral-100">
                        <span
                          className="block h-full rounded-full bg-amber-400"
                          style={{ width: `${(k / count) * 100}%` }}
                        />
                      </span>
                      <span className="w-6 text-right tabular-nums text-neutral-500">
                        {k}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : (
            <div className="flex items-start gap-4">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-amber-50 text-amber-500">
                <IoStarOutline className="h-6 w-6" aria-hidden />
              </span>
              <div>
                <p className="font-semibold">No reviews yet</p>
                <p className="text-sm text-neutral-500">
                  Reviews come from customers who bought this product, so you
                  know they&apos;re real.
                </p>
              </div>
            </div>
          )}
          <div className="border-t border-neutral-100 pt-5">{action}</div>
        </aside>

        {count > 0 && (
          <ul className="flex flex-col gap-3">
            {reviews.map((r) => (
              <li
                key={r.id}
                className="flex flex-col gap-3 rounded-2xl border border-neutral-200 bg-white p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span
                      className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-neutral-100 text-sm font-semibold uppercase text-neutral-600"
                      aria-hidden
                    >
                      {r.author.charAt(0)}
                    </span>
                    <div>
                      <p className="text-sm font-semibold">{r.author}</p>
                      {r.verified && (
                        <p className="flex items-center gap-1 text-xs text-emerald-700">
                          <IoCheckmarkCircle className="h-3.5 w-3.5" aria-hidden />
                          Verified purchase
                        </p>
                      )}
                    </div>
                  </div>
                  <span className="shrink-0 text-xs text-neutral-400">
                    {new Date(r.created_at).toLocaleDateString("en-KE", {
                      dateStyle: "medium",
                      timeZone: "Africa/Nairobi",
                    })}
                  </span>
                </div>
                <Stars value={r.rating} />
                {r.body && (
                  <p className="whitespace-pre-line text-sm leading-relaxed text-neutral-700">
                    {r.body}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
