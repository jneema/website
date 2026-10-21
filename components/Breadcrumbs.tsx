import Link from "next/link";
import { IoChevronForward } from "react-icons/io5";

export function Breadcrumbs({
  items,
}: {
  items: { label: string; href?: string }[];
}) {
  return (
    <nav aria-label="Breadcrumb" className="text-sm text-neutral-500">
      <ol className="flex flex-wrap items-center gap-1.5">
        {[{ label: "Home", href: "/" }, ...items].map((item, i, all) => (
          <li key={item.label} className="flex items-center gap-1.5">
            {item.href && i < all.length - 1 ? (
              <Link href={item.href} className="hover:text-accent">
                {item.label}
              </Link>
            ) : (
              <span className="text-neutral-900">{item.label}</span>
            )}
            {i < all.length - 1 && (
              <IoChevronForward className="h-3 w-3" aria-hidden />
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
