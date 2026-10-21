import Link from "next/link";
import { IoCheckmarkCircle } from "react-icons/io5";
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

  return (
    <section
      id="reviews"
      className="grid scroll-mt-40 gap-8 lg:grid-cols-[320px_1fr]"
    >
      <div className="flex flex-col gap-4">
        <h2 className="text-xl font-semibold sm:text-2xl">Customer reviews</h2>
        {count > 0 ? (
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <span className="text-4xl font-bold">{average.toFixed(1)}</span>
              <div>
                <Stars value={average} className="h-5 w-5" />
                <p className="text-sm text-neutral-500">
                  {count} {count === 1 ? "review" : "reviews"}
                </p>
              </div>
            </div>
            <ul
              className="flex flex-col gap-1.5 text-sm"
              aria-label="Ratings breakdown"
            >
              {[5, 4, 3, 2, 1].map((n) => {
                const k = reviews.filter((r) => r.rating === n).length;
                return (
                  <li key={n} className="flex items-center gap-2">
                    <span className="w-12 text-neutral-500">{n} star</span>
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
          <p className="text-sm text-neutral-500">No reviews yet.</p>
        )}

        {!customer ? (
          <p className="text-sm text-neutral-600">
            Bought this?{" "}
            <Link
              href={`/account/login?next=${encodeURIComponent(`/product/${product.slug}#reviews`)}`}
              className="font-medium text-accent hover:underline"
            >
              Sign in
            </Link>{" "}
            to review it.
          </p>
        ) : bought ? (
          <ReviewForm
            slug={product.slug}
            defaultName={mine?.author ?? customer.name ?? ""}
            existing={
              mine ? { rating: mine.rating, body: mine.body ?? "" } : undefined
            }
          />
        ) : (
          <p className="text-sm text-neutral-500">
            Reviews are from customers who bought this product.
          </p>
        )}
      </div>

      {count > 0 && (
        <ul className="flex flex-col divide-y divide-neutral-200 rounded-2xl border border-neutral-200 bg-white">
          {reviews.map((r) => (
            <li key={r.id} className="flex flex-col gap-2 p-5">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <Stars value={r.rating} />
                <span className="font-medium">{r.author}</span>
                {r.verified && (
                  <span className="flex items-center gap-1 text-xs text-emerald-700">
                    <IoCheckmarkCircle className="h-3.5 w-3.5" aria-hidden />{" "}
                    Verified purchase
                  </span>
                )}
                <span className="text-xs text-neutral-400">
                  {new Date(r.created_at).toLocaleDateString("en-KE", {
                    dateStyle: "medium",
                    timeZone: "Africa/Nairobi",
                  })}
                </span>
              </div>
              {r.body && (
                <p className="whitespace-pre-line text-sm leading-relaxed text-neutral-700">
                  {r.body}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
