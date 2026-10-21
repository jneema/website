import { IoStar, IoStarHalf, IoStarOutline } from "react-icons/io5";

/** Read-only star rating, e.g. 4.3 → ★★★★½. */
export function Stars({
  value,
  className = "h-4 w-4",
}: {
  value: number;
  className?: string;
}) {
  return (
    <span
      className="inline-flex text-amber-500"
      role="img"
      aria-label={`${value.toFixed(1)} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((n) => {
        const Icon =
          value >= n - 0.25
            ? IoStar
            : value >= n - 0.75
              ? IoStarHalf
              : IoStarOutline;
        return <Icon key={n} className={className} aria-hidden />;
      })}
    </span>
  );
}
