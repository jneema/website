import Link from "next/link";
import {
  IoBagCheckOutline,
  IoCallOutline,
  IoCarOutline,
  IoHeartOutline,
  IoPersonCircleOutline,
  IoPersonOutline,
  IoPricetagOutline,
} from "react-icons/io5";
import { CartLink } from "./CartLink";
import { CategoryIcon } from "./CategoryIcon";
import { Logo } from "./Logo";
import { SearchBox } from "./SearchBox";
import { getCategories } from "@/lib/categories";
import { getCustomer } from "@/lib/customers";
import { formatPrice, store } from "@/lib/data";

export async function Header() {
  const [categories, customer] = await Promise.all([
    getCategories(),
    getCustomer(),
  ]);
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur">
      <div className="bg-neutral-900 text-xs text-neutral-200">
        <div className="mx-auto flex max-w-7xl items-center justify-center gap-6 px-4 py-2 sm:justify-between">
          <p className="flex items-center gap-2">
            <IoCarOutline className="h-4 w-4 text-accent" aria-hidden />
            Free delivery in Nairobi on orders over{" "}
            {formatPrice(store.freeDeliveryOver)}
          </p>
          <a
            href={`tel:${store.phone.replace(/\s/g, "")}`}
            className="hidden items-center gap-2 hover:text-white sm:flex"
          >
            <IoCallOutline className="h-4 w-4" aria-hidden />
            {store.phone}
          </a>
        </div>
      </div>

      <div className="border-b border-neutral-200">
        <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3 sm:gap-8">
          <Logo />
          <SearchBox className="hidden flex-1 md:block md:max-w-xl" />
          <div className="ml-auto flex items-center gap-1">
            <Link
              href="/orders"
              aria-label="My orders"
              className="hidden items-center gap-2 rounded-full px-3 py-2 text-sm font-medium transition hover:bg-neutral-100 md:flex"
            >
              <IoBagCheckOutline className="h-6 w-6" aria-hidden />
              <span className="hidden lg:inline">Orders</span>
            </Link>
            <Link
              href="/account/wishlist"
              aria-label="Saved items"
              className="hidden items-center gap-2 rounded-full px-3 py-2 text-sm font-medium transition hover:bg-neutral-100 sm:flex"
            >
              <IoHeartOutline className="h-6 w-6" aria-hidden />
              <span className="hidden lg:inline">Saved</span>
            </Link>
            <Link
              href="/account"
              aria-label={customer ? "My account" : "Sign in"}
              className="flex items-center gap-2 rounded-full px-3 py-2 text-sm font-medium transition hover:bg-neutral-100"
            >
              {customer ? (
                <IoPersonCircleOutline
                  className="h-6 w-6 text-accent"
                  aria-hidden
                />
              ) : (
                <IoPersonOutline className="h-6 w-6" aria-hidden />
              )}
              <span className="hidden sm:inline">
                {customer
                  ? (customer.name?.split(" ")[0] ?? "Account")
                  : "Sign in"}
              </span>
            </Link>
            <CartLink />
          </div>
        </div>
        <div className="px-4 pb-3 md:hidden">
          <SearchBox />
        </div>
      </div>

      <nav aria-label="Categories" className="border-b border-neutral-200">
        <div className="no-scrollbar mx-auto flex max-w-7xl gap-1 overflow-x-auto px-2 text-sm whitespace-nowrap sm:px-4">
          <Link
            href="/category/sale"
            className="flex items-center gap-1.5 px-3 py-3 font-semibold text-accent"
          >
            <IoPricetagOutline className="h-4 w-4" aria-hidden /> Sale
          </Link>
          {categories.map((c) => (
            <Link
              key={c.slug}
              href={`/category/${c.slug}`}
              className="flex items-center gap-1.5 px-3 py-3 text-neutral-700 transition hover:text-accent"
            >
              <CategoryIcon icon={c.icon} className="h-4 w-4" /> {c.name}
            </Link>
          ))}
          <Link
            href="/category/all"
            className="px-3 py-3 font-medium text-neutral-700 hover:text-accent"
          >
            All products
          </Link>
        </div>
      </nav>
    </header>
  );
}
