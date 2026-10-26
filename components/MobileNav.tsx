"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  IoBagCheckOutline,
  IoCartOutline,
  IoGridOutline,
  IoHomeOutline,
  IoPersonOutline,
} from "react-icons/io5";
import { useCart } from "./CartProvider";

// Deals live in the category bar (Sale), so the tab bar has room for orders.
const links = [
  { href: "/", label: "Home", icon: IoHomeOutline },
  { href: "/category/all", label: "Shop", icon: IoGridOutline },
  {
    href: "/orders",
    label: "Orders",
    icon: IoBagCheckOutline,
    also: ["/order", "/track"],
  },
  { href: "/account", label: "Account", icon: IoPersonOutline },
  { href: "/cart", label: "Cart", icon: IoCartOutline, also: ["/checkout"] },
];

// Bottom tab bar shown on phones only.
export function MobileNav() {
  const pathname = usePathname();
  const { count } = useCart();

  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-neutral-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      <ul className="grid grid-cols-5">
        {links.map(({ href, label, icon: Icon, also = [] }) => {
          const active =
            href === "/"
              ? pathname === "/"
              : [href, ...also].some(
                  (p) => pathname === p || pathname.startsWith(`${p}/`),
                );
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`relative flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${active ? "text-accent" : "text-neutral-500"}`}
              >
                <Icon className="h-6 w-6" aria-hidden />
                {label}
                {href === "/cart" && count > 0 && (
                  <span className="absolute left-1/2 top-1 ml-2 grid h-4 min-w-4 place-items-center rounded-full bg-accent px-1 text-[10px] text-white">
                    {count}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
