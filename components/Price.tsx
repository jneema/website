import { formatPrice, type Product } from "@/lib/data";

export const discount = (p: Product) =>
  p.oldPrice ? Math.round(((p.oldPrice - p.price) / p.oldPrice) * 100) : 0;

export function Price({
  product,
  large,
}: {
  product: Product;
  large?: boolean;
}) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-2">
      <span
        className={`font-bold ${large ? "text-3xl" : "text-sm sm:text-base"}`}
      >
        {formatPrice(product.price)}
      </span>
      {product.oldPrice && (
        <>
          <span
            className={`text-neutral-400 line-through ${large ? "text-base" : "text-xs"}`}
          >
            {formatPrice(product.oldPrice)}
          </span>
          {large && (
            <span className="rounded bg-red-50 px-2 py-0.5 text-sm font-semibold text-red-600">
              Save {discount(product)}%
            </span>
          )}
        </>
      )}
    </div>
  );
}
