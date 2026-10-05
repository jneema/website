"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { IoBagCheckOutline, IoCubeOutline, IoGridOutline, IoLogOutOutline, IoOpenOutline, IoPeopleOutline } from "react-icons/io5";
import { logout } from "../actions";

const nav = [
  { href: "/admin", label: "Dashboard", icon: IoGridOutline },
  { href: "/admin/orders", label: "Orders", icon: IoBagCheckOutline },
  { href: "/admin/products", label: "Products", icon: IoCubeOutline },
  { href: "/admin/customers", label: "Customers", icon: IoPeopleOutline },
];

export function Sidebar({ storeName, toFulfil }: { storeName: string; toFulfil: number }) {
  const path = usePathname();
  const active = (href: string) => (href === "/admin" ? path === href : path.startsWith(href));

  const links = nav.map(({ href, label, icon: Icon }) => (
    <Link
      key={href}
      href={href}
      aria-current={active(href) ? "page" : undefined}
      className={`flex shrink-0 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
        active(href) ? "bg-neutral-100 text-neutral-900" : "text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900"
      }`}
    >
      <Icon className="h-5 w-5" aria-hidden />
      {label}
      {href === "/admin/orders" && toFulfil > 0 && (
        <span className={`ml-auto rounded-full px-2 text-xs font-semibold tabular-nums bg-accent text-white`}>
          {toFulfil}
          <span className="sr-only"> to fulfil</span>
        </span>
      )}
    </Link>
  ));

  return (
    <aside className="sticky top-0 z-20 flex flex-col border-b border-neutral-200 bg-white lg:h-dvh lg:w-60 lg:shrink-0 lg:border-b-0 lg:border-r">
      <div className="flex items-center gap-2.5 px-4 py-3 lg:px-6 lg:py-6">
        <span className="grid h-8 w-8 place-items-center rounded-lg bg-accent text-white">
          <IoCubeOutline className="h-4 w-4" aria-hidden />
        </span>
        <div className="leading-tight">
          <p className="text-sm font-bold">{storeName}</p>
          <p className="text-xs text-neutral-500">Admin</p>
        </div>
      </div>

      <nav aria-label="Admin" className="no-scrollbar flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-1 lg:flex-col lg:overflow-visible lg:pb-0">
        {links}
      </nav>

      <div className="hidden flex-col gap-1 border-t border-neutral-100 p-3 lg:flex">
        <Link href="/" target="_blank" className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900">
          <IoOpenOutline className="h-5 w-5" aria-hidden /> View store
        </Link>
        <form action={logout}>
          <button className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900">
            <IoLogOutOutline className="h-5 w-5" aria-hidden /> Sign out
          </button>
        </form>
      </div>
    </aside>
  );
}
