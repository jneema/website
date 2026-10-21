"use client";

import { useActionState, useState } from "react";
import { IoStar, IoStarOutline } from "react-icons/io5";
import { submitReview, type ReviewState } from "@/app/(shop)/account/actions";

export function ReviewForm({
  slug,
  defaultName,
  existing,
}: {
  slug: string;
  defaultName: string;
  existing?: { rating: number; body: string };
}) {
  const [state, action, pending] = useActionState<ReviewState, FormData>(
    submitReview,
    {},
  );
  const [rating, setRating] = useState(existing?.rating ?? 0);
  const [hover, setHover] = useState(0);
  const shown = hover || rating;

  return (
    <form
      action={action}
      className="flex flex-col gap-3 rounded-2xl border border-neutral-200 bg-white p-5"
    >
      <h3 className="font-semibold">
        {existing ? "Update your review" : "Write a review"}
      </h3>
      <input type="hidden" name="slug" value={slug} />
      <fieldset onMouseLeave={() => setHover(0)}>
        <legend className="mb-1 text-sm font-medium">Your rating</legend>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <label
              key={n}
              onMouseEnter={() => setHover(n)}
              className="cursor-pointer text-amber-500 has-[:focus-visible]:rounded has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent"
            >
              <input
                type="radio"
                name="rating"
                value={n}
                checked={rating === n}
                onChange={() => setRating(n)}
                className="sr-only"
              />
              {n <= shown ? (
                <IoStar className="h-7 w-7" aria-hidden />
              ) : (
                <IoStarOutline className="h-7 w-7" aria-hidden />
              )}
              <span className="sr-only">
                {n} {n === 1 ? "star" : "stars"}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Name shown
        <input
          name="author"
          defaultValue={defaultName}
          maxLength={60}
          className="rounded-lg border border-neutral-300 px-3 py-2 font-normal outline-none focus:border-accent focus:ring-4 focus:ring-accent/10"
        />
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Review <span className="sr-only">(optional)</span>
        <textarea
          name="body"
          defaultValue={existing?.body}
          rows={4}
          maxLength={2000}
          placeholder="What did you like? How's the quality?"
          className="rounded-lg border border-neutral-300 px-3 py-2 font-normal outline-none focus:border-accent focus:ring-4 focus:ring-accent/10"
        />
      </label>
      {state.error && (
        <p
          role="alert"
          className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
        >
          {state.error}
        </p>
      )}
      {state.saved && (
        <p role="status" className="text-sm text-emerald-700">
          Thanks! Your review is up.
        </p>
      )}
      <button
        disabled={pending || !rating}
        className="rounded-xl bg-neutral-900 py-2.5 text-sm font-semibold text-white hover:bg-neutral-700 disabled:opacity-50"
      >
        {pending ? "Posting…" : existing ? "Update review" : "Post review"}
      </button>
    </form>
  );
}
