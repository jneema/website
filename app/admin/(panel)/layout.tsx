import type { Metadata } from "next";
import Link from "next/link";
import { IoLogOutOutline, IoOpenOutline } from "react-icons/io5";
import { requireAdmin } from "@/lib/admin";
import { store } from "@/lib/data";
import { statusCounts } from "@/lib/orders";
import { logout } from "../actions";
import { Sidebar } from "../_components/Sidebar";

export const metadata: Metadata = { title: { default: "Admin", template: `%s · Admin | ${store.name}` }, robots: { index: false } };

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  const counts = await statusCounts();

  return (
    <div className="lg:flex">
      <Sidebar storeName={store.name} toFulfil={counts.paid ?? 0} />
      <main className="flex w-full min-w-0 max-w-[1440px] flex-col gap-6 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
        {children}
        {/* Sidebar footer links, for phones where the sidebar is a top bar. */}
        <div className="flex items-center justify-center gap-6 border-t border-neutral-200 pt-6 text-sm text-neutral-500 lg:hidden">
          <Link href="/" className="flex items-center gap-1.5 hover:text-neutral-900">
            <IoOpenOutline className="h-4 w-4" aria-hidden /> View store
          </Link>
          <form action={logout}>
            <button className="flex items-center gap-1.5 hover:text-neutral-900">
              <IoLogOutOutline className="h-4 w-4" aria-hidden /> Sign out
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
