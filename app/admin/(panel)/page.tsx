import type { Metadata } from "next";
import Link from "next/link";
import {
  IoAlertCircleOutline,
  IoArrowForward,
  IoBarChartOutline,
  IoCubeOutline,
  IoWarningOutline,
} from "react-icons/io5";
import { formatPrice } from "@/lib/data";
import { getZone } from "@/lib/delivery";
import {
  dailySales,
  lowStock,
  ranges,
  salesByZone,
  summary,
  topProducts,
} from "@/lib/insights";
import { statusCounts } from "@/lib/orders";
import { refundsNeeded } from "@/lib/payments";
import {
  Delta,
  HBarChart,
  RevenueChart,
  StatTile,
} from "../_components/charts";
import { fmtCompact } from "../_components/format";
import { Card, Empty, PageHeader, Tabs } from "../_components/ui";

export const metadata: Metadata = { title: "Dashboard" };

type Props = { searchParams: Promise<{ days?: string }> };

export default async function Dashboard({ searchParams }: Props) {
  const { days: param } = await searchParams;
  const range = ranges.find((r) => String(r.days) === param) ?? ranges[1];
  const { days, label: period } = range;

  const [
    { current: now, previous: before },
    daily,
    top,
    zones,
    stock,
    counts,
    refunds,
  ] = await Promise.all([
    summary(days),
    dailySales(days),
    topProducts(days),
    salesByZone(days),
    lowStock(),
    statusCounts(),
    refundsNeeded(),
  ]);

  const aov = (t: typeof now) =>
    t.orders ? Math.round(t.revenue / t.orders) : 0;

  // Only what needs doing right now; hidden when there's nothing.
  const todo = [
    {
      n: refunds,
      icon: IoAlertCircleOutline,
      tone: "bg-red-50 text-red-600",
      text: (n: number) => `${n === 1 ? "payment" : "payments"} to refund`,
      href: "/admin/payments?refund=needed",
    },
    {
      n: counts.paid ?? 0,
      icon: IoCubeOutline,
      tone: "bg-sky-50 text-sky-600",
      text: (n: number) => `paid ${n === 1 ? "order" : "orders"} to dispatch`,
      href: "/admin/orders?status=paid",
    },
    {
      n: stock.length,
      icon: IoWarningOutline,
      tone: "bg-amber-50 text-amber-600",
      text: (n: number) => `${n === 1 ? "product" : "products"} low on stock`,
      href: "/admin/products?visible=active&sort=stock&dir=asc",
    },
  ].filter((t) => t.n > 0);

  return (
    <>
      <PageHeader
        title="Dashboard"
        description={`Sales over the last ${period}.`}
      >
        <Tabs
          label="Date range"
          items={ranges.map((r) => ({
            href: `/admin?days=${r.days}`,
            label: r.label,
            active: r.days === days,
          }))}
        />
      </PageHeader>

      {todo.length > 0 && (
        <div
          className={`grid gap-3 ${todo.length > 1 ? "sm:grid-cols-2" : ""} ${todo.length > 2 ? "xl:grid-cols-3" : ""}`}
        >
          {todo.map((t) => (
            <Link
              key={t.href}
              href={t.href}
              className="group flex items-center gap-3 rounded-xl border border-neutral-200 bg-white px-4 py-3 text-sm transition hover:border-neutral-300 hover:shadow-sm"
            >
              <span
                className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${t.tone}`}
              >
                <t.icon className="h-5 w-5" aria-hidden />
              </span>
              <span className="text-neutral-600">
                <span className="font-semibold tabular-nums text-neutral-900">
                  {t.n}
                </span>{" "}
                {t.text(t.n)}
              </span>
              <IoArrowForward
                className="ml-auto h-4 w-4 text-neutral-400 transition group-hover:translate-x-0.5 group-hover:text-neutral-700"
                aria-hidden
              />
            </Link>
          ))}
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[1fr_280px]">
        <Card>
          <div className="mb-6 flex flex-col gap-1">
            <p className="text-sm text-neutral-500">Revenue</p>
            <p className="text-4xl font-semibold tracking-tight">
              {formatPrice(now.revenue)}
            </p>
            <Delta now={now.revenue} before={before.revenue} period={period} />
          </div>
          {now.orders ? (
            <RevenueChart data={daily} />
          ) : (
            <Empty icon={IoBarChartOutline}>
              No paid orders in the last {period}. Daily revenue will chart
              here.
            </Empty>
          )}
        </Card>

        <div className="grid gap-6 sm:grid-cols-3 xl:grid-cols-1">
          <StatTile
            label="Orders"
            value={now.orders.toLocaleString("en-KE")}
            now={now.orders}
            before={before.orders}
            period={period}
          />
          <StatTile
            label="Average order"
            value={formatPrice(aov(now))}
            now={aov(now)}
            before={aov(before)}
            period={period}
          />
          <StatTile
            label="Customers"
            value={now.customers.toLocaleString("en-KE")}
            now={now.customers}
            before={before.customers}
            period={period}
          />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card
          title="Top products"
          action={<span className="text-xs text-neutral-500">Revenue</span>}
        >
          {top.length ? (
            <HBarChart
              caption="Top products by revenue"
              rows={top.map((p) => ({
                key: p.slug,
                label: p.name,
                href: `/admin/products/${p.slug}`,
                value: p.revenue,
                display: fmtCompact(p.revenue),
                detail: `${p.units} sold`,
              }))}
            />
          ) : (
            <Empty>Nothing sold in this period.</Empty>
          )}
        </Card>

        <Card
          title="Sales by delivery zone"
          action={<span className="text-xs text-neutral-500">Revenue</span>}
        >
          {zones.length ? (
            <HBarChart
              caption="Revenue by delivery zone"
              rows={zones.map((z) => ({
                key: z.zone_id,
                label: getZone(z.zone_id)?.name ?? z.zone_id,
                value: z.revenue,
                display: fmtCompact(z.revenue),
                detail: `${z.orders} ${z.orders === 1 ? "order" : "orders"}`,
              }))}
            />
          ) : (
            <Empty>No deliveries in this period.</Empty>
          )}
        </Card>
      </div>
    </>
  );
}
