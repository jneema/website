"use client";

import Image from "next/image";
import { useState } from "react";
import { CategoryIcon } from "./CategoryIcon";
import { store, type Product } from "@/lib/data";

type Props = {
  product: Product;
  sizes: string;
  priority?: boolean;
  className?: string;
  size?: "sm" | "md" | "lg"; // placeholder scale: cart thumb / card / product page
};

// Fills its (relative) parent. Falls back to a branded placeholder when the
// product has no image or the image fails to load.
export function ProductImage({
  product,
  sizes,
  priority,
  className = "",
  size = "md",
}: Props) {
  const [failed, setFailed] = useState<string>();
  const src = product.image;

  if (!src || failed === src) {
    return (
      <div
        role="img"
        aria-label={`${product.name} — image coming soon`}
        className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-neutral-100 to-neutral-200 text-neutral-400"
      >
        <CategoryIcon
          icon={product.categoryIcon}
          className={
            size === "sm"
              ? "h-7 w-7"
              : size === "lg"
                ? "h-20 w-20"
                : "h-12 w-12"
          }
        />
        {size !== "sm" && (
          <>
            <span
              className={`font-semibold tracking-tight text-neutral-400/80 ${size === "lg" ? "text-lg" : "text-xs"}`}
            >
              {store.name}
            </span>
            <span
              className={`text-neutral-400 ${size === "lg" ? "text-sm" : "text-[11px]"}`}
            >
              Image coming soon
            </span>
          </>
        )}
      </div>
    );
  }

  return (
    <Image
      src={src}
      alt={product.name}
      fill
      sizes={sizes}
      priority={priority}
      // Uploads (/api/images/…) and picsum go through the optimizer; other pasted
      // URLs are shown as-is, since next.config only allows known hosts.
      unoptimized={
        !src.startsWith("/") &&
        !/^https:\/\/(picsum\.photos|[\w-]+\.supabase\.co)\//.test(src)
      }
      onError={() => setFailed(src)}
      className={`object-cover ${className}`}
    />
  );
}
