import type { Metadata } from "next";
import { IoPricetagsOutline } from "react-icons/io5";
import { badge, tone } from "@/lib/badge";
import { describeCoupon, listCoupons } from "@/lib/coupons";
import { removeCoupon, toggleCoupon } from "../../actions";
import { CouponForm } from "../../_components/CouponForm";
import { ConfirmAction } from "../../_components/Dialog";
import { fmtDate } from "../../_components/format";
import { tdClass, theadClass } from "../../_components/table";
import { buttonClass, Card, Empty, PageHeader } from "../../_components/ui";

export const metadata: Metadata = { title: "Coupons" };

export default async function CouponsPage() {
  const coupons = await listCoupons();
  const now = new Date();
  return (
    <>
      <PageHeader
        title="Coupons"
        description="Promo codes shoppers enter at checkout. Discounts apply to items, not delivery."
      />
      <Card title="New coupon">
        <CouponForm />
      </Card>
      <Card flush>
        {coupons.length ? (
          <div className="overflow-x-auto rounded-xl">
            <table className="w-full min-w-[720px] text-sm">
              <thead className={theadClass}>
                <tr>
                  <th className="px-3 py-2.5 pl-5 font-medium">Code</th>
                  <th className="px-3 py-2.5 font-medium">Discount</th>
                  <th className="px-3 py-2.5 font-medium">Used</th>
                  <th className="px-3 py-2.5 font-medium">Expires</th>
                  <th className="px-3 py-2.5 font-medium">Status</th>
                  <th className="w-px px-3 py-2.5 pr-5 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {coupons.map((c) => {
                  const expired = c.expires_at && new Date(c.expires_at) <= now;
                  const usedUp = c.max_uses !== null && c.uses >= c.max_uses;
                  const [label, color] = !c.active
                    ? ["Off", tone.neutral]
                    : expired
                      ? ["Expired", tone.neutral]
                      : usedUp
                        ? ["Used up", tone.amber]
                        : ["Active", tone.green];
                  return (
                    <tr
                      key={c.code}
                      className={!c.active || expired ? "text-neutral-500" : ""}
                    >
                      <td className={`${tdClass} font-mono font-semibold`}>
                        {c.code}
                      </td>
                      <td className={tdClass}>
                        {describeCoupon(c)}
                        {c.once_per_customer && (
                          <p className="text-xs text-neutral-500">
                            Once per customer
                          </p>
                        )}
                      </td>
                      <td className={`${tdClass} tabular-nums`}>
                        {c.uses}
                        {c.max_uses !== null && ` / ${c.max_uses}`}
                      </td>
                      <td className={tdClass}>
                        {c.expires_at ? fmtDate(c.expires_at) : "Never"}
                      </td>
                      <td className={tdClass}>
                        <span className={`${badge} ${color}`}>{label}</span>
                      </td>
                      <td className={tdClass}>
                        <div className="flex gap-2">
                          <form action={toggleCoupon}>
                            <input type="hidden" name="code" value={c.code} />
                            <input
                              type="hidden"
                              name="active"
                              value={String(!c.active)}
                            />
                            <button
                              className={`${buttonClass.secondary} whitespace-nowrap px-3 py-1.5 text-xs`}
                            >
                              {c.active ? "Turn off" : "Turn on"}
                            </button>
                          </form>
                          <ConfirmAction
                            action={removeCoupon}
                            fields={{ code: c.code }}
                            confirm={{
                              kind: "delete",
                              title: `Delete ${c.code}?`,
                              description: c.uses
                                ? "It's been used, so it'll be turned off instead and kept for order history."
                                : "Shoppers won't be able to use it.",
                              confirmLabel: "Delete",
                            }}
                            className={`${buttonClass.danger} px-3 py-1.5 text-xs`}
                          >
                            Delete
                          </ConfirmAction>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty icon={IoPricetagsOutline}>
            No coupons yet. Create one above, then share the code.
          </Empty>
        )}
      </Card>
    </>
  );
}
