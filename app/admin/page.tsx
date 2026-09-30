import type { Metadata } from "next";
import Link from "next/link";
import { IoCallOutline, IoLocationOutline, IoLogOutOutline, IoLogoWhatsapp } from "react-icons/io5";
import { formatPrice } from "@/lib/data";
import { getZone } from "@/lib/delivery";
import { isAdmin } from "@/lib/admin";
import { isMock } from "@/lib/mpesa";
import { statusBadge } from "@/lib/order-status";
import { listOrders, statuses, statusLabel, type OrderStatus } from "@/lib/orders";
import { displayPhone } from "@/lib/validation";
import { login, logout, updateStatus } from "./actions";

export const metadata: Metadata = { title: "Orders", robots: { index: false } };

const input = "rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-sm font-normal outline-none focus:border-neutral-900 focus:ring-4 focus:ring-neutral-900/10";

type Props = { searchParams: Promise<{ status?: string; error?: string }> };

export default async function AdminPage({ searchParams }: Props) {
  const { status, error } = await searchParams;

  if (!process.env.ADMIN_PASSWORD) {
    return <p className="py-16 text-center text-neutral-500">Admin is disabled. Set ADMIN_PASSWORD to enable it.</p>;
  }

  if (!(await isAdmin())) {
    return (
      <form action={login} className="mx-auto flex w-full max-w-sm flex-col gap-4 rounded-2xl border border-neutral-200 bg-white p-6">
        <h1 className="text-xl font-bold">Admin sign in</h1>
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Username
          <input name="username" autoComplete="username" required autoFocus className={input} />
        </label>
        <div className="flex flex-col gap-1.5">
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Password
            <input name="password" type="password" autoComplete="current-password" required aria-invalid={!!error} className={input} />
          </label>
          {error && <p role="alert" className="text-xs text-red-600">Wrong username or password.</p>}
        </div>
        <button className="mt-1 rounded-xl bg-neutral-900 py-3 font-semibold text-white">Sign in</button>
      </form>
    );
  }

  const filter = statuses.includes(status as OrderStatus) ? (status as OrderStatus) : undefined;
  // Default view: orders that need action.
  const orders = filter ? await listOrders(filter) : (await listOrders()).filter((o) => o.status === "paid" || o.status === "dispatched");
  const tabs: { key?: OrderStatus; label: string }[] = [{ label: "To fulfil" }, ...statuses.map((s) => ({ key: s, label: statusLabel[s] }))];

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Orders</h1>
        <div className="flex items-center gap-3">
          {isMock && <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">M-Pesa mock mode</span>}
          <form action={logout}>
            <button className="flex items-center gap-1.5 text-sm text-neutral-500 hover:text-neutral-900">
              <IoLogOutOutline className="h-4 w-4" aria-hidden /> Sign out
            </button>
          </form>
        </div>
      </div>

      <nav className="no-scrollbar -mx-4 -mt-6 flex gap-2 overflow-x-auto px-4 text-sm sm:mx-0 sm:px-0">
        {tabs.map((t) => (
          <Link
            key={t.label}
            href={t.key ? `/admin?status=${t.key}` : "/admin"}
            className={`shrink-0 rounded-full border px-4 py-1.5 ${filter === t.key ? "border-neutral-900 bg-neutral-900 text-white" : "border-neutral-300 bg-white"}`}
          >
            {t.label}
          </Link>
        ))}
      </nav>

      {orders.length === 0 && <p className="-mt-4 rounded-2xl border border-dashed border-neutral-300 bg-white py-12 text-center text-neutral-500">No orders here.</p>}

      <div className="-mt-4 grid gap-4 lg:grid-cols-2">
        {orders.map((o) => (
          <article key={o.id} className="flex flex-col gap-3 rounded-2xl border border-neutral-200 bg-white p-5 text-sm">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-mono font-semibold">{o.id}</p>
                <p className="text-xs text-neutral-500">
                  {new Date(o.created_at).toLocaleString("en-KE", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Nairobi" })}
                </p>
              </div>
              <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusBadge[o.status]}`}>{statusLabel[o.status]}</span>
            </div>

            <div className="flex flex-col gap-1">
              <p className="font-medium">{o.name}</p>
              <p className="flex items-center gap-3">
                <a href={`tel:+${o.phone}`} className="flex items-center gap-1 text-accent hover:underline">
                  <IoCallOutline className="h-4 w-4" aria-hidden /> {displayPhone(o.phone)}
                </a>
                <a href={`https://wa.me/${o.phone}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-emerald-700 hover:underline">
                  <IoLogoWhatsapp className="h-4 w-4" aria-hidden /> WhatsApp
                </a>
              </p>
              <p className="flex gap-1 text-neutral-600">
                <IoLocationOutline className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> {o.address} · {getZone(o.zone_id)?.name ?? o.zone_id}
              </p>
              {o.notes && <p className="rounded-lg bg-amber-50 p-2 text-amber-900">{o.notes}</p>}
            </div>

            <ul className="border-y border-neutral-100 py-2">
              {o.items.map((i) => (
                <li key={i.slug + i.variant} className="flex justify-between gap-2">
                  <span>{i.qty} × {i.name}{i.variant && ` (${i.variant})`}</span>
                  <span className="text-neutral-500">{formatPrice(i.price * i.qty)}</span>
                </li>
              ))}
            </ul>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <p>
                <span className="font-bold">{formatPrice(o.total)}</span>
                <span className="text-neutral-500"> · {o.delivery_fee ? `incl. ${formatPrice(o.delivery_fee)} delivery` : "free delivery"}</span>
              </p>
              {o.mpesa_receipt && <p className="font-mono text-xs text-emerald-700">M-Pesa {o.mpesa_receipt}</p>}
              {o.payment_error && o.status === "failed" && <p className="text-xs text-red-600">{o.payment_error}</p>}
            </div>

            <form action={updateStatus} className="flex gap-2">
              <input type="hidden" name="id" value={o.id} />
              <select name="status" defaultValue={o.status} className="flex-1 rounded-lg border border-neutral-300 bg-white px-3 py-2">
                {statuses.map((s) => <option key={s} value={s}>{statusLabel[s]}</option>)}
              </select>
              <button className="rounded-lg bg-neutral-900 px-4 py-2 font-medium text-white">Update</button>
            </form>
          </article>
        ))}
      </div>
    </>
  );
}
