import type { Metadata } from "next";
import { IoMailOutline } from "react-icons/io5";
import { emailConfigured } from "@/lib/email";
import {
  listCampaigns,
  listSubscribers,
  subscriberStats,
} from "@/lib/marketing";
import { PlainTile } from "../../_components/charts";
import { CampaignForm } from "../../_components/CampaignForm";
import { fmtDate, fmtDateTime } from "../../_components/format";
import { tdClass, theadClass } from "../../_components/table";
import { Card, Empty, PageHeader } from "../../_components/ui";

export const metadata: Metadata = { title: "Marketing" };

const sourceLabel: Record<string, string> = {
  checkout: "Checkout",
  account: "Account",
  footer: "Newsletter form",
};

export default async function MarketingPage() {
  const [stats, campaigns, subscribers] = await Promise.all([
    subscriberStats(),
    listCampaigns(),
    listSubscribers(100),
  ]);
  return (
    <>
      <PageHeader
        title="Marketing"
        description="Email offers to customers who opted in. Abandoned-checkout reminders go out automatically."
      />
      {!emailConfigured() && (
        <p
          role="status"
          className="rounded-lg border border-amber-200 bg-amber-50 px-5 py-3 text-sm text-amber-900"
        >
          Email isn&apos;t set up yet: set <code>RESEND_API_KEY</code> and{" "}
          <code>EMAIL_FROM</code>. Until then emails are only written to the
          server log.
        </p>
      )}
      <div className="grid gap-3 sm:grid-cols-3">
        <PlainTile
          label="Subscribers"
          value={stats.active.toLocaleString("en-KE")}
          detail={`${stats.last30} joined in the last 30 days`}
        />
        <PlainTile
          label="Unsubscribed"
          value={stats.unsubscribed.toLocaleString("en-KE")}
        />
        <PlainTile
          label="Campaigns sent"
          value={String(campaigns.filter((c) => c.sent_at).length)}
          detail={
            campaigns[0]?.sent_at
              ? `Last on ${fmtDate(campaigns[0].sent_at)}`
              : undefined
          }
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_400px] xl:items-start">
        <Card title="New campaign">
          <CampaignForm subscribers={stats.active} />
        </Card>
        <Card title="Sent campaigns" flush>
          {campaigns.length ? (
            <ul className="divide-y divide-neutral-100 text-sm">
              {campaigns.map((c) => (
                <li key={c.id} className="px-5 py-3">
                  <p className="font-medium">{c.subject}</p>
                  <p className="text-xs text-neutral-500">
                    {c.sent_at
                      ? `${fmtDateTime(c.sent_at)} · ${c.recipients} recipients`
                      : "Didn't finish sending"}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <Empty icon={IoMailOutline}>No campaigns yet.</Empty>
          )}
        </Card>
      </div>

      <Card title="Subscribers" flush>
        {subscribers.length ? (
          <div className="overflow-x-auto rounded-b-xl">
            <table className="w-full min-w-[560px] text-sm">
              <thead className={theadClass}>
                <tr>
                  <th className="px-3 py-2.5 pl-5 font-medium">Email</th>
                  <th className="px-3 py-2.5 font-medium">Joined from</th>
                  <th className="px-3 py-2.5 pr-5 font-medium">Since</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {subscribers.map((s) => (
                  <tr
                    key={s.email}
                    className={s.unsubscribed_at ? "text-neutral-400" : ""}
                  >
                    <td className={tdClass}>
                      {s.email}
                      {s.name && (
                        <span className="text-neutral-500"> · {s.name}</span>
                      )}
                    </td>
                    <td className={tdClass}>
                      {sourceLabel[s.source] ?? s.source}
                    </td>
                    <td className={tdClass}>
                      {s.unsubscribed_at
                        ? `Unsubscribed ${fmtDate(s.unsubscribed_at)}`
                        : fmtDate(s.subscribed_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty>
            No subscribers yet. Shoppers can opt in at checkout, in their
            account, or in the footer.
          </Empty>
        )}
      </Card>
    </>
  );
}
