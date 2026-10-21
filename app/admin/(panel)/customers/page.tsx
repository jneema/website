import type { Metadata } from "next";
import Link from "next/link";
import { IoLogoWhatsapp, IoPeopleOutline } from "react-icons/io5";
import { formatPrice } from "@/lib/data";
import { customers, customerSorts } from "@/lib/insights";
import { displayPhone } from "@/lib/validation";
import { fmtDate, timeAgo } from "../../_components/format";
import {
  ActiveFilters,
  link,
  tdClass,
  Th,
  theadClass,
  type Params,
} from "../../_components/table";
import { Card, Empty, PageHeader, SearchForm } from "../../_components/ui";
import { badge, tone } from "@/lib/badge";

export const metadata: Metadata = { title: "Customers" };

const buyerTypes = { repeat: "Repeat buyers", once: "One-time buyers" };

export default async function CustomersPage({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const view = await searchParams;
  const { q } = view;
  const sort = (
    view.sort && view.sort in customerSorts ? view.sort : "spent"
  ) as keyof typeof customerSorts;
  const dir = view.dir === "asc" ? "asc" : "desc";
  const buyers =
    view.buyers === "repeat" || view.buyers === "once"
      ? view.buyers
      : undefined;
  const everyone = await customers({ limit: 100_000 });
  const list = await customers({
    q: q?.trim() || undefined,
    buyers,
    sort,
    dir,
  });

  const base = "/admin/customers";
  const chips = buyers
    ? [
        {
          label: buyerTypes[buyers],
          clear: link(base, view, { buyers: undefined }),
        },
      ]
    : [];
  const sortBy = (key: string, firstDir?: "asc" | "desc") => ({
    key,
    current: sort,
    dir: dir as "asc" | "desc",
    firstDir,
  });

  const repeat = everyone.filter((c) => c.orders > 1).length;
  const lifetime = everyone.length
    ? Math.round(everyone.reduce((s, c) => s + c.spent, 0) / everyone.length)
    : 0;
  const stats = [
    {
      label: "Paying customers",
      value: everyone.length.toLocaleString("en-KE"),
    },
    {
      label: "Came back to buy again",
      value: everyone.length
        ? `${Math.round((repeat / everyone.length) * 100)}%`
        : "—",
    },
    { label: "Average spend per customer", value: formatPrice(lifetime) },
  ];

  return (
    <>
      <PageHeader
        title="Customers"
        description="Everyone who has paid for an order, grouped by phone number."
      />

      <section
        aria-label="Customer summary"
        className="grid gap-6 sm:grid-cols-3"
      >
        {stats.map((s) => (
          <div
            key={s.label}
            className="rounded-xl border border-neutral-200 bg-white px-5 py-4"
          >
            <p className="text-sm text-neutral-500">{s.label}</p>
            <p className="mt-1 text-2xl font-semibold tracking-tight">
              {s.value}
            </p>
          </div>
        ))}
      </section>

      <div className="flex flex-col gap-3">
        <SearchForm
          placeholder="Name or phone"
          q={q}
          keep={{ ...view, q: undefined }}
        />
        <ActiveFilters items={chips} clearAll={link(base, { q })} />
      </div>

      <Card flush>
        {list.length ? (
          <div className="overflow-x-auto rounded-xl">
            <table className="w-full min-w-[720px] text-sm">
              <thead className={theadClass}>
                <tr>
                  <Th
                    label="Customer"
                    base={base}
                    params={view}
                    sort={sortBy("name", "asc")}
                  />
                  <Th
                    label="Orders"
                    base={base}
                    params={view}
                    sort={sortBy("orders")}
                    filter={{
                      param: "buyers",
                      options: [
                        { label: "All customers" },
                        ...Object.entries(buyerTypes).map(([value, label]) => ({
                          value,
                          label,
                        })),
                      ],
                    }}
                  />
                  <Th
                    label="Total spent"
                    align="right"
                    base={base}
                    params={view}
                    sort={sortBy("spent")}
                  />
                  <Th
                    label="Last order"
                    base={base}
                    params={view}
                    sort={sortBy("last")}
                  />
                  <Th
                    label="Customer since"
                    base={base}
                    params={view}
                    sort={sortBy("first")}
                  />
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {list.map((c) => (
                  <tr key={c.phone} className="hover:bg-neutral-50">
                    <td className={tdClass}>
                      <p className="font-medium">{c.name}</p>
                      <p className="flex items-center gap-2 text-xs text-neutral-500">
                        <a href={`tel:+${c.phone}`} className="hover:underline">
                          {displayPhone(c.phone)}
                        </a>
                        <a
                          href={`https://wa.me/${c.phone}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`WhatsApp ${c.name}`}
                          className="text-emerald-700"
                        >
                          <IoLogoWhatsapp className="h-3.5 w-3.5" aria-hidden />
                        </a>
                        {c.email && <span className="truncate">{c.email}</span>}
                      </p>
                    </td>
                    <td className={`${tdClass} tabular-nums`}>
                      <Link
                        href={`/admin/orders?status=all&q=${c.phone.slice(3)}`}
                        className="hover:underline"
                      >
                        {c.orders}
                      </Link>
                      {c.orders > 1 && (
                        <span className={`ml-2 ${badge} ${tone.green}`}>
                          Repeat
                        </span>
                      )}
                    </td>
                    <td
                      className={`${tdClass} text-right font-semibold tabular-nums`}
                    >
                      {formatPrice(c.spent)}
                    </td>
                    <td className={`${tdClass} text-neutral-600`}>
                      {timeAgo(c.last_order)}
                    </td>
                    <td className={`${tdClass} text-neutral-600`}>
                      {fmtDate(c.first_order)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty icon={IoPeopleOutline}>
            {q || buyers
              ? "No customers match these filters."
              : "No paying customers yet."}
          </Empty>
        )}
      </Card>
    </>
  );
}
