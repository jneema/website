import type { Metadata } from "next";
import Link from "next/link";
import {
  IoBagCheckOutline,
  IoChevronForward,
  IoDownloadOutline,
} from "react-icons/io5";
import { formatPrice } from "@/lib/data";
import { getZone, zones } from "@/lib/delivery";
import { isFinished, statusBadge } from "@/lib/order-status";
import {
  listOrders,
  orderSorts,
  statusCounts,
  statuses,
  statusLabel,
  type OrderStatus,
} from "@/lib/orders";
import { displayPhone } from "@/lib/validation";
import { updateStatus } from "../../actions";
import { ConfirmAction } from "../../_components/Dialog";
import { fmtDateTime, itemCount } from "../../_components/format";
import { statusConfirm } from "../../_components/statusConfirm";
import {
  ActiveFilters,
  link,
  tdClass,
  Th,
  theadClass,
  type Params,
} from "../../_components/table";
import {
  buttonClass,
  Card,
  Empty,
  PageHeader,
  SearchForm,
} from "../../_components/ui";
import { badge } from "@/lib/badge";

export const metadata: Metadata = { title: "Orders" };

// The one-click next step for orders being fulfilled.
const nextStep: Partial<
  Record<OrderStatus, { status: OrderStatus; label: string }>
> = {
  paid: { status: "dispatched", label: "Dispatch" },
  dispatched: { status: "delivered", label: "Delivered" },
};

// Why Dispatch is greyed out for orders with no next step.
const noDispatch: Partial<Record<OrderStatus, string>> = {
  pending_payment: "Can't dispatch until the customer pays.",
  failed: "Payment failed, so there's nothing to dispatch.",
  delivered: "Already delivered.",
  cancelled: "This order was cancelled.",
  expired: "Never paid, so the order expired.",
};

const periods = [
  { value: "1", label: "Last 24 hours" },
  { value: "7", label: "Last 7 days" },
  { value: "30", label: "Last 30 days" },
  { value: "90", label: "Last 90 days" },
];

type Props = { searchParams: Promise<Params> };

export default async function OrdersPage({ searchParams }: Props) {
  const params = await searchParams;
  const { q, zone, since } = params;
  // Everything by default, finished orders greyed out; "To fulfil" narrows to paid + out for delivery.
  const status = params.status ?? "all";
  const sort = (
    params.sort && params.sort in orderSorts ? params.sort : "date"
  ) as keyof typeof orderSorts;
  const dir = params.dir === "asc" ? "asc" : "desc";
  const view = { ...params };
  const defaultStatus = "all";

  const [orders, counts] = await Promise.all([
    listOrders({
      status:
        status === "todo"
          ? ["paid", "dispatched"]
          : statuses.includes(status as OrderStatus)
            ? (status as OrderStatus)
            : undefined,
      q: q?.trim() || undefined,
      zone: getZone(zone) ? zone : undefined,
      sinceDays: periods.some((p) => p.value === since)
        ? Number(since)
        : undefined,
      sort,
      dir,
    }),
    statusCounts(),
  ]);

  const base = "/admin/orders";
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const statusName =
    status === "todo"
      ? "To fulfil"
      : status === "all"
        ? "All"
        : statusLabel[status as OrderStatus];
  const chips = [
    status !== defaultStatus && {
      label: `Status: ${statusName}`,
      clear: link(base, view, { status: undefined }),
    },
    zone && {
      label: `Zone: ${getZone(zone)?.name ?? zone}`,
      clear: link(base, view, { zone: undefined }),
    },
    since && {
      label: periods.find((p) => p.value === since)?.label ?? "Date",
      clear: link(base, view, { since: undefined }),
    },
  ].filter((c): c is { label: string; clear: string } => !!c);
  const sortBy = (key: string, firstDir?: "asc" | "desc") => ({
    key,
    current: sort,
    dir: dir as "asc" | "desc",
    firstDir,
  });

  return (
    <>
      <PageHeader title="Orders" description="Track payments and deliveries.">
        <a
          href={link(`${base}/export`, {
            status: statuses.includes(status as OrderStatus)
              ? status
              : undefined,
          })}
          className={buttonClass.secondary}
        >
          <IoDownloadOutline className="h-4 w-4" aria-hidden /> Export CSV
        </a>
      </PageHeader>

      <div className="flex flex-col gap-3">
        <SearchForm
          placeholder="Order number, name or phone"
          q={q}
          keep={{ ...view, q: undefined }}
        />
        <ActiveFilters items={chips} clearAll={link(base, { q })} />
      </div>

      <Card flush>
        {orders.length ? (
          <div className="overflow-x-auto rounded-xl">
            <table className="w-full min-w-[820px] text-sm">
              <thead className={theadClass}>
                <tr>
                  <Th
                    label="Order"
                    base={base}
                    params={view}
                    sort={sortBy("date")}
                    filter={{
                      param: "since",
                      options: [{ label: "Any time" }, ...periods],
                    }}
                  />
                  <Th
                    label="Customer"
                    base={base}
                    params={view}
                    sort={sortBy("name", "asc")}
                  />
                  <Th
                    label="Delivery"
                    base={base}
                    params={view}
                    filter={{
                      param: "zone",
                      options: [
                        { label: "All zones" },
                        ...zones.map((z) => ({ value: z.id, label: z.name })),
                      ],
                    }}
                  />
                  <Th
                    label="Total"
                    align="right"
                    base={base}
                    params={view}
                    sort={sortBy("total")}
                  />
                  <Th
                    label="Status"
                    base={base}
                    params={view}
                    filter={{
                      param: "status",
                      value: status,
                      defaultValue: defaultStatus,
                      options: [
                        {
                          value: "todo",
                          label: "To fulfil",
                          count: (counts.paid ?? 0) + (counts.dispatched ?? 0),
                        },
                        { value: "all", label: "All", count: total },
                        ...statuses.map((s) => ({
                          value: s,
                          label: statusLabel[s],
                          count: counts[s] ?? 0,
                        })),
                      ],
                    }}
                  />
                  <Th
                    label="Actions"
                    base={base}
                    params={view}
                    className="w-px"
                  />
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {orders.map((o) => {
                  const next = nextStep[o.status];
                  const done = isFinished(o.status);
                  return (
                    <tr
                      key={o.id}
                      className={`transition hover:bg-neutral-50 ${done ? "opacity-55 hover:opacity-100" : ""}`}
                    >
                      <td className={tdClass}>
                        <Link
                          href={`/admin/orders/${o.id}`}
                          className="font-mono font-semibold hover:underline"
                        >
                          {o.id}
                        </Link>
                        <p className="text-xs text-neutral-500">
                          {fmtDateTime(o.created_at)}
                        </p>
                      </td>
                      <td className={tdClass}>
                        <p className="font-medium">{o.name}</p>
                        <p className="text-xs text-neutral-500">
                          {displayPhone(o.phone)}
                        </p>
                      </td>
                      <td className={`${tdClass} max-w-52`}>
                        <p>{getZone(o.zone_id)?.name ?? o.zone_id}</p>
                        <p className="truncate text-xs text-neutral-500">
                          {o.address}
                        </p>
                      </td>
                      <td className={`${tdClass} text-right`}>
                        <p className="font-semibold tabular-nums">
                          {formatPrice(o.total)}
                        </p>
                        <p className="text-xs text-neutral-500">
                          {itemCount(o.items)}{" "}
                          {itemCount(o.items) === 1 ? "item" : "items"}
                        </p>
                      </td>
                      <td className={tdClass}>
                        <span className={`${badge} ${statusBadge[o.status]}`}>
                          {statusLabel[o.status]}
                        </span>
                        {o.discount > 0 && (
                          <p className="mt-1 text-xs text-neutral-500">
                            Coupon {o.coupon_code}
                          </p>
                        )}
                      </td>
                      <td className={`${tdClass} w-px`}>
                        <div className="flex items-center gap-1">
                          {next ? (
                            <ConfirmAction
                              action={updateStatus}
                              fields={{ id: o.id, status: next.status }}
                              confirm={statusConfirm(o, next.status)}
                              className={`${buttonClass.secondary} min-w-24 px-3 py-1.5 text-xs`}
                            >
                              {next.label}
                            </ConfirmAction>
                          ) : (
                            // Disabled buttons get no hover events, so the
                            // wrapper carries the tooltip and the cursor.
                            <span
                              tabIndex={0}
                              aria-describedby={`why-${o.id}`}
                              className="group relative cursor-not-allowed rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-accent"
                            >
                              <button
                                type="button"
                                disabled
                                tabIndex={-1}
                                className={`${buttonClass.secondary} pointer-events-none min-w-24 px-3 py-1.5 text-xs`}
                              >
                                Dispatch
                              </button>
                              <span
                                id={`why-${o.id}`}
                                role="tooltip"
                                className="pointer-events-none absolute right-0 bottom-full z-10 mb-1.5 w-max max-w-56 rounded-md bg-neutral-900 px-2.5 py-1.5 text-xs text-white opacity-0 shadow-lg transition group-hover:opacity-100 group-focus-visible:opacity-100"
                              >
                                {noDispatch[o.status]}
                              </span>
                            </span>
                          )}
                          <Link
                            href={`/admin/orders/${o.id}`}
                            aria-label={`Open order ${o.id}`}
                            className="grid h-8 w-8 place-items-center rounded-lg text-neutral-400 hover:bg-neutral-100 hover:text-neutral-900"
                          >
                            <IoChevronForward className="h-4 w-4" aria-hidden />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty icon={IoBagCheckOutline}>
            {q
              ? `No orders match “${q}”.`
              : status === "todo" && chips.length === 1
                ? "All caught up — nothing to fulfil."
                : total === 0
                  ? "No orders yet."
                  : "No orders match these filters."}
          </Empty>
        )}
      </Card>
      {orders.length === 200 && (
        <p className="text-xs text-neutral-500">
          Showing the first 200. Narrow the filters or export CSV to see the
          rest.
        </p>
      )}
    </>
  );
}
