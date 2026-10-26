"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// A link that marks itself aria-current="page" on its own page (or below it),
// so it can be styled with aria-[current=page]: classes.
export function NavLink({
  href,
  also = [],
  ...props
}: React.ComponentProps<typeof Link> & {
  href: string;
  also?: string[]; // other paths that count as this link's page
}) {
  const pathname = usePathname();
  const active = [href, ...also].some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  );
  return (
    <Link href={href} aria-current={active ? "page" : undefined} {...props} />
  );
}
