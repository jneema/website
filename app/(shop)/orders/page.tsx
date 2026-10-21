import type { Metadata } from "next";
import Link from "next/link";
import { IoSearchOutline } from "react-icons/io5";
import { AccountOrders } from "@/components/AccountOrders";
import { DeviceOrders } from "@/components/DeviceOrders";
import { PageHeader } from "@/components/PageHeader";
import { getCustomer } from "@/lib/customers";
import { customerOrders } from "@/lib/orders";

export const metadata: Metadata = {
  title: "My orders",
  robots: { index: false },
};

// Signed in: every order on the account. Otherwise: orders remembered on this device.
export default async function MyOrdersPage() {
  const customer = await getCustomer();
  if (!customer) return <DeviceOrders />;
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <PageHeader
        title="My orders"
        crumbs={[{ label: "Account", href: "/account" }, { label: "Orders" }]}
      >
        <Link
          href="/track"
          className="flex items-center gap-1.5 text-sm font-medium text-accent hover:underline"
        >
          <IoSearchOutline className="h-4 w-4" aria-hidden /> Find another order
        </Link>
      </PageHeader>
      <AccountOrders orders={await customerOrders(customer.id)} />
    </div>
  );
}
