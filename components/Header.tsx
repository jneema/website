import {
  IoBagCheckOutline,
  IoCallOutline,
  IoCarOutline,
  IoPersonCircleOutline,
  IoPersonOutline,
  IoPricetagOutline,
} from "react-icons/io5";
import { CartLink } from "./CartLink";
import { CategoryIcon } from "./CategoryIcon";
import { Logo } from "./Logo";
import { NavLink } from "./NavLink";
import { SearchBox } from "./SearchBox";
import { SavedLink } from "./WishlistProvider";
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
            <NavLink
              href="/orders"
              also={["/order", "/track"]}
              aria-label="My orders"
              className="hidden items-center gap-2 rounded-full px-3 py-2 text-sm font-medium transition hover:bg-neutral-100 aria-[current=page]:bg-accent/10 aria-[current=page]:text-accent md:flex"
            >
              <IoBagCheckOutline className="h-6 w-6" aria-hidden />
              <span className="hidden lg:inline">Orders</span>
            </NavLink>
            <SavedLink />
            <NavLink
              href="/account"
              aria-label={customer ? "My account" : "Sign in"}
              className="flex items-center gap-2 rounded-full px-3 py-2 text-sm font-medium transition hover:bg-neutral-100 aria-[current=page]:bg-accent/10 aria-[current=page]:text-accent"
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
            </NavLink>
            <CartLink />
          </div>
        </div>
        <div className="px-4 pb-3 md:hidden">
          <SearchBox />
        </div>
      </div>

      <nav aria-label="Categories" className="border-b border-neutral-200">
        <div className="no-scrollbar mx-auto flex max-w-7xl gap-1 overflow-x-auto px-2 text-sm whitespace-nowrap sm:px-4">
          <NavLink
            href="/category/sale"
            className="flex items-center gap-1.5 px-3 py-3 font-semibold text-accent aria-[current=page]:shadow-[inset_0_-2px_0_currentColor]"
          >
            <IoPricetagOutline className="h-4 w-4" aria-hidden /> Sale
          </NavLink>
          {categories.map((c) => (
            <NavLink
              key={c.slug}
              href={`/category/${c.slug}`}
              className="flex items-center gap-1.5 px-3 py-3 text-neutral-700 transition hover:text-accent aria-[current=page]:text-accent aria-[current=page]:shadow-[inset_0_-2px_0_currentColor]"
            >
              <CategoryIcon icon={c.icon} className="h-4 w-4" /> {c.name}
            </NavLink>
          ))}
          <NavLink
            href="/category/all"
            className="px-3 py-3 font-medium text-neutral-700 hover:text-accent aria-[current=page]:text-accent aria-[current=page]:shadow-[inset_0_-2px_0_currentColor]"
          >
            All products
          </NavLink>
        </div>
      </nav>
    </header>
  );
}
