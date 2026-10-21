"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState } from "react";
import {
  IoBagCheckOutline,
  IoCardOutline,
  IoChatbubbleEllipsesOutline,
  IoCloseOutline,
  IoCubeOutline,
  IoFolderOpenOutline,
  IoGridOutline,
  IoLogOutOutline,
  IoMailOutline,
  IoMenuOutline,
  IoOpenOutline,
  IoPeopleOutline,
  IoPricetagsOutline,
} from "react-icons/io5";
import { logout } from "../actions";
import { useOverlay } from "./Dialog";

const nav = [
  { href: "/admin", label: "Dashboard", icon: IoGridOutline },
  { href: "/admin/orders", label: "Orders", icon: IoBagCheckOutline },
  { href: "/admin/payments", label: "Payments", icon: IoCardOutline },
  { href: "/admin/products", label: "Products", icon: IoCubeOutline },
  { href: "/admin/categories", label: "Categories", icon: IoFolderOpenOutline },
  { href: "/admin/customers", label: "Customers", icon: IoPeopleOutline },
  {
    href: "/admin/reviews",
    label: "Reviews",
    icon: IoChatbubbleEllipsesOutline,
  },
  { href: "/admin/coupons", label: "Coupons", icon: IoPricetagsOutline },
  { href: "/admin/marketing", label: "Marketing", icon: IoMailOutline },
];

const itemClass = "flex items-center gap-3 rounded-lg px-3 py-2 text-sm";

// Full sidebar on desktop; on phones a top bar whose menu button opens the same sidebar as a drawer.
export function Sidebar({
  storeName,
  toFulfil,
  refunds,
}: {
  storeName: string;
  toFulfil: number;
  refunds: number;
}) {
  const path = usePathname();
  // The page the drawer was opened on: navigating anywhere closes it.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === path;
  const setOpen = (o: boolean) => setOpenOn(o ? path : null);
  const drawer = useRef<HTMLDivElement>(null);
  useOverlay(open, drawer, () => setOpen(false));

  const active = (href: string) =>
    href === "/admin" ? path === href : path.startsWith(href);

  const brand = (
    <div className="flex items-center gap-2.5">
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-accent text-white">
        <IoCubeOutline className="h-4 w-4" aria-hidden />
      </span>
      <div className="leading-tight">
        <p className="text-sm font-bold">{storeName}</p>
        <p className="text-xs text-neutral-500">Admin</p>
      </div>
    </div>
  );

  const body = (
    <>
      <nav
        aria-label="Admin"
        className="flex flex-1 flex-col gap-1 overflow-y-auto px-3"
      >
        {nav.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            aria-current={active(href) ? "page" : undefined}
            className={`${itemClass} font-medium transition ${
              active(href)
                ? "bg-neutral-100 text-neutral-900"
                : "text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900"
            }`}
          >
            <Icon className="h-5 w-5" aria-hidden />
            {label}
            {href === "/admin/orders" && toFulfil > 0 && (
              <span className="ml-auto rounded-full bg-accent px-2 text-xs font-semibold tabular-nums text-white">
                {toFulfil}
                <span className="sr-only"> to fulfil</span>
              </span>
            )}
            {href === "/admin/payments" && refunds > 0 && (
              <span className="ml-auto rounded-full bg-red-600 px-2 text-xs font-semibold tabular-nums text-white">
                {refunds}
                <span className="sr-only">
                  {" "}
                  {refunds === 1 ? "refund" : "refunds"} to make
                </span>
              </span>
            )}
          </Link>
        ))}
      </nav>

      <div className="flex flex-col gap-1 border-t border-neutral-100 p-3">
        <Link
          href="/"
          target="_blank"
          className={`${itemClass} text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900`}
        >
          <IoOpenOutline className="h-5 w-5" aria-hidden /> View store
        </Link>
        <form action={logout}>
          <button
            className={`${itemClass} w-full text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900`}
          >
            <IoLogOutOutline className="h-5 w-5" aria-hidden /> Sign out
          </button>
        </form>
      </div>
    </>
  );

  return (
    <>
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-neutral-200 bg-white lg:flex">
        <div className="px-6 py-6">{brand}</div>
        {body}
      </aside>

      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-neutral-200 bg-white px-4 py-3 lg:hidden">
        {brand}
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-expanded={open}
          aria-controls="admin-drawer"
          className="relative grid h-10 w-10 place-items-center rounded-lg text-neutral-700 hover:bg-neutral-100"
        >
          <IoMenuOutline className="h-6 w-6" aria-hidden />
          <span className="sr-only">
            Open menu{toFulfil > 0 ? `, ${toFulfil} orders to fulfil` : ""}
            {refunds > 0 ? `, ${refunds} refunds to make` : ""}
          </span>
          {toFulfil + refunds > 0 && (
            <span
              className="absolute right-2 top-2 h-2 w-2 rounded-full bg-accent ring-2 ring-white"
              aria-hidden
            />
          )}
        </button>
      </header>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 animate-fade-in bg-neutral-900/40 backdrop-blur-[2px]"
            onClick={() => setOpen(false)}
            aria-hidden
          />
          <div
            ref={drawer}
            id="admin-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Admin menu"
            tabIndex={-1}
            className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] animate-slide-in flex-col bg-white shadow-xl outline-none"
          >
            <div className="flex items-center justify-between px-4 py-3">
              {brand}
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="grid h-10 w-10 place-items-center rounded-lg text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900"
              >
                <IoCloseOutline className="h-6 w-6" aria-hidden />
                <span className="sr-only">Close menu</span>
              </button>
            </div>
            {body}
          </div>
        </div>
      )}
    </>
  );
}
