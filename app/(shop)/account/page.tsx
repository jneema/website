import type { Metadata } from "next";
import Link from "next/link";
import {
  IoChevronForward,
  IoHeartOutline,
  IoLogOutOutline,
} from "react-icons/io5";
import { AccountOrders } from "@/components/AccountOrders";
import { PageHeader } from "@/components/PageHeader";
import { requireCustomer } from "@/lib/customers";
import { subscription } from "@/lib/marketing";
import { customerOrders } from "@/lib/orders";
import { displayPhone } from "@/lib/validation";
import { wishlistSlugs } from "@/lib/wishlist";
import { signOutAction } from "./actions";
import { ProfileForm } from "./ProfileForm";

export const metadata: Metadata = {
  title: "My account",
  robots: { index: false },
};

export default async function AccountPage() {
  const customer = await requireCustomer("/account");
  const [orders, saved, sub] = await Promise.all([
    customerOrders(customer.id),
    wishlistSlugs(customer.id),
    subscription(customer.email),
  ]);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <PageHeader
        title={
          customer.name ? `Hi, ${customer.name.split(" ")[0]}` : "My account"
        }
        crumbs={[{ label: "Account" }]}
      >
        <form action={signOutAction}>
          <button className="flex items-center gap-1.5 text-sm font-medium text-neutral-600 hover:text-neutral-900">
            <IoLogOutOutline className="h-4 w-4" aria-hidden /> Sign out
          </button>
        </form>
      </PageHeader>

      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Recent orders</h2>
          {orders.length > 3 && (
            <Link
              href="/orders"
              className="text-sm font-medium text-accent hover:underline"
            >
              All {orders.length} orders
            </Link>
          )}
        </div>
        <AccountOrders orders={orders.slice(0, 3)} />
      </section>

      <Link
        href="/account/wishlist"
        className="group flex items-center gap-4 rounded-2xl border border-neutral-200 bg-white p-4 transition hover:border-neutral-300 hover:shadow-md sm:p-5"
      >
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-accent/10 text-accent">
          <IoHeartOutline className="h-5 w-5" aria-hidden />
        </span>
        <span className="flex-1">
          <span className="block font-semibold">Saved items</span>
          <span className="text-sm text-neutral-500">
            {saved.length
              ? `${saved.length} ${saved.length === 1 ? "product" : "products"}`
              : "Tap the heart on any product to save it"}
          </span>
        </span>
        <IoChevronForward
          className="h-5 w-5 text-neutral-300 group-hover:text-neutral-500"
          aria-hidden
        />
      </Link>

      <section className="flex flex-col gap-3">
        <h2 className="font-semibold">Your details</h2>
        <ProfileForm
          email={customer.email}
          name={customer.name ?? ""}
          phone={customer.phone ? displayPhone(customer.phone) : ""}
          subscribed={!!sub}
        />
      </section>
    </div>
  );
}
