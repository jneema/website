import type { Metadata } from "next";
import Link from "next/link";
import {
  IoAlertCircleOutline,
  IoBarChartOutline,
  IoCardOutline,
} from "react-icons/io5";
import { badge, tone } from "@/lib/badge";
import { formatPrice } from "@/lib/data";
import { ranges } from "@/lib/insights";
import {
  paymentBadge,
  paymentLabel,
  paymentStatuses,
  type PaymentStatus,
} from "@/lib/payment-status";
import {
  dailyPayments,
  failureReasons,
  listPayments,
  paymentSummary,
} from "@/lib/payments";
import { displayPhone } from "@/lib/validation";
import { refundDone } from "../../actions";
import { HBarChart, OutcomeChart, PlainTile } from "../../_components/charts";
import { ConfirmAction } from "../../_components/Dialog";
import { fmtDateTime } from "../../_components/format";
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
  Tabs,
} from "../../_components/ui";

export const metadata: Metadata = { title: "Payments" };

type Props = { searchParams: Promise<Params> };

export default async function PaymentsPage({ searchParams }: Props) {
  const params = await searchParams;
  const range = ranges.find((r) => String(r.days) === params.days) ?? ranges[1];
  const { days, label: period } = range;
  const status = paymentStatuses.includes(params.status as PaymentStatus)
    ? (params.status as PaymentStatus)
    : undefined;
  const refund =
    params.refund === "needed" || params.refund === "refunded"
      ? params.refund
      : undefined;
  const q = params.q?.trim() || undefined;
  const view = { ...params };
  const base = "/admin/payments";

  const [sum, daily, reasons, payments] = await Promise.all([
    paymentSummary(days),
    dailyPayments(days),
    failureReasons(days),
    // Searching or looking at refunds goes beyond the date range.
    listPayments({ status, refund, q, days: q || refund ? undefined : days }),
  ]);
  const settled = sum.paid + sum.failed;
  const successRate = settled ? Math.round((sum.paid / settled) * 100) : null;

  const chips = [
    status && {
      label: `Status: ${paymentLabel[status]}`,
      clear: link(base, view, { status: undefined }),
    },
    refund && {
      label: refund === "needed" ? "Refund needed" : "Refunded",
      clear: link(base, view, { refund: undefined }),
    },
  ].filter((c): c is { label: string; clear: string } => !!c);

  return (
    <>
      <PageHeader
        title="Payments"
        description={`Every M-Pesa prompt sent over the last ${period}, and how it ended.`}
      >
        <Tabs
          label="Date range"
          items={ranges.map((r) => ({
            href: link(base, { ...view, days: String(r.days) }),
            label: r.label,
            active: r.days === days,
          }))}
        />
      </PageHeader>

      {sum.refunds > 0 && (
        <Link
          href={link(base, { refund: "needed" })}
          className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 transition hover:border-red-300"
        >
          <IoAlertCircleOutline className="h-5 w-5 shrink-0" aria-hidden />
          <span>
            <strong className="tabular-nums">{sum.refunds}</strong>{" "}
            {sum.refunds === 1 ? "payment needs" : "payments need"} refunding (
            {formatPrice(sum.refund_amount)}). Refund from the M-Pesa portal,
            then mark it refunded here.
          </span>
        </Link>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <PlainTile
          label="Collected"
          value={formatPrice(sum.collected)}
          detail={`${sum.paid} successful ${sum.paid === 1 ? "payment" : "payments"}`}
        />
        <PlainTile
          label="Success rate"
          value={successRate === null ? "—" : `${successRate}%`}
          detail={`of ${settled} finished ${settled === 1 ? "prompt" : "prompts"}`}
        />
        <PlainTile
          label="Failed"
          value={String(sum.failed)}
          detail={reasons[0] ? `Mostly: ${reasons[0].reason}` : "None"}
        />
        <PlainTile
          label="Waiting for PIN"
          value={String(sum.pending)}
          detail="Settled automatically"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <Card title="Prompts per day">
          {sum.attempts ? (
            <OutcomeChart data={daily} />
          ) : (
            <Empty icon={IoBarChartOutline}>
              No payments in the last {period}.
            </Empty>
          )}
        </Card>
        <Card title="Why payments failed">
          {reasons.length ? (
            <HBarChart
              caption="Failed payments by reason"
              rows={reasons.map((r) => ({
                key: r.reason,
                label: r.reason,
                value: r.n,
                display: String(r.n),
                detail: `${Math.round((r.n / sum.failed) * 100)}% of failures`,
              }))}
            />
          ) : (
            <Empty>No failed payments.</Empty>
          )}
        </Card>
      </div>

      <div className="flex flex-col gap-3">
        <SearchForm
          placeholder="Order, receipt, name or phone"
          q={q}
          keep={{ ...view, q: undefined }}
        />
        <ActiveFilters
          items={chips}
          clearAll={link(base, { q, days: params.days })}
        />
      </div>

      <Card flush>
        {payments.length ? (
          <div className="overflow-x-auto rounded-xl">
            <table className="w-full min-w-[820px] text-sm">
              <thead className={theadClass}>
                <tr>
                  <Th label="Sent" base={base} params={view} />
                  <Th label="Order" base={base} params={view} />
                  <Th label="Amount" align="right" base={base} params={view} />
                  <Th
                    label="Status"
                    base={base}
                    params={view}
                    filter={{
                      param: "status",
                      options: [
                        { label: "Any status" },
                        ...paymentStatuses.map((s) => ({
                          value: s,
                          label: paymentLabel[s],
                        })),
                      ],
                    }}
                  />
                  <Th
                    label="Refund"
                    base={base}
                    params={view}
                    filter={{
                      param: "refund",
                      options: [
                        { label: "Any" },
                        { value: "needed", label: "Refund needed" },
                        { value: "refunded", label: "Refunded" },
                      ],
                    }}
                  />
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {payments.map((p) => (
                  <tr
                    key={p.checkout_request_id}
                    className="align-top hover:bg-neutral-50"
                  >
                    <td className={tdClass}>
                      <p className="whitespace-nowrap">
                        {fmtDateTime(p.created_at)}
                      </p>
                      <p className="text-xs text-neutral-500">
                        {displayPhone(p.phone)}
                      </p>
                    </td>
                    <td className={tdClass}>
                      <Link
                        href={`/admin/orders/${p.order_id}`}
                        className="font-mono font-semibold hover:underline"
                      >
                        {p.order_id}
                      </Link>
                      <p className="text-xs text-neutral-500">{p.customer}</p>
                    </td>
                    <td className={`${tdClass} text-right`}>
                      <p className="font-semibold tabular-nums">
                        {formatPrice(p.paid_amount ?? p.amount)}
                      </p>
                      {p.receipt && (
                        <p className="font-mono text-xs text-neutral-500">
                          {p.receipt}
                        </p>
                      )}
                    </td>
                    <td className={`${tdClass} max-w-64`}>
                      <span className={`${badge} ${paymentBadge[p.status]}`}>
                        {paymentLabel[p.status]}
                      </span>
                      {p.reason && (
                        <p className="mt-1 text-xs text-neutral-500">
                          {p.reason}
                        </p>
                      )}
                    </td>
                    <td className={`${tdClass} max-w-72`}>
                      {p.refund_status === "needed" ? (
                        <div className="flex flex-col items-start gap-2">
                          <span className={`${badge} ${tone.red}`}>
                            Refund needed
                          </span>
                          <p className="text-xs text-neutral-500">
                            {p.refund_reason}
                          </p>
                          <ConfirmAction
                            action={refundDone}
                            fields={{ id: p.checkout_request_id }}
                            confirm={{
                              kind: "change",
                              title: `Mark ${formatPrice(p.paid_amount ?? p.amount)} as refunded?`,
                              description: `Only once you've sent the money back to ${displayPhone(p.phone)} from the M-Pesa portal${p.receipt ? ` (receipt ${p.receipt})` : ""}.`,
                              confirmLabel: "Mark refunded",
                            }}
                            className={`${buttonClass.secondary} px-3 py-1.5 text-xs`}
                          >
                            Mark refunded
                          </ConfirmAction>
                        </div>
                      ) : p.refund_status === "refunded" ? (
                        <span className={`${badge} ${tone.neutral}`}>
                          Refunded
                        </span>
                      ) : (
                        <span className="text-neutral-300">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty icon={IoCardOutline}>
            {q
              ? `No payments match “${q}”.`
              : chips.length
                ? "No payments match these filters."
                : `No payments in the last ${period}.`}
          </Empty>
        )}
      </Card>
      {payments.length === 200 && (
        <p className="text-xs text-neutral-500">
          Showing the latest 200. Narrow the filters to see others.
        </p>
      )}
    </>
  );
}
