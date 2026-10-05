import type { Metadata } from "next";
import { after } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { store } from "@/lib/data";
import { statusCounts } from "@/lib/orders";
import { reconcileStalePayments } from "@/lib/payments";
import { Sidebar } from "../_components/Sidebar";

export const metadata: Metadata = { title: { default: "Admin", template: `%s · Admin | ${store.name}` }, robots: { index: false } };

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  const counts = await statusCounts();
  // Settle payments stuck on "Awaiting payment" after the page is sent, so admin never waits on Safaricom.
  after(() => reconcileStalePayments().catch((e) => console.error("Payment reconcile failed", e)));

  return (
    <div className="lg:flex">
      <Sidebar storeName={store.name} toFulfil={counts.paid ?? 0} />
      <main className="flex w-full min-w-0 max-w-[1440px] flex-col gap-6 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
        {children}
      </main>
    </div>
  );
}
