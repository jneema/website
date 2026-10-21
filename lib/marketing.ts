import { randomBytes } from "node:crypto";
import { query } from "./db";
import { layout, sendBatch, siteUrl, type Email } from "./email";

// Email subscribers (people who opted in at checkout, in their account or in the footer)
// and the campaigns sent to them. Every marketing email carries an unsubscribe link.

export type Subscriber = {
  email: string;
  name: string | null;
  token: string;
  source: string;
  subscribed_at: Date;
  unsubscribed_at: Date | null;
};
export type Campaign = {
  id: string;
  subject: string;
  body: string;
  recipients: number;
  created_at: Date;
  sent_at: Date | null;
};

export const unsubscribeUrl = (token: string) =>
  siteUrl(`/unsubscribe?t=${token}`);

/** For the List-Unsubscribe header: email apps POST here to unsubscribe in one click. */
export const unsubscribeHeaders = (token: string) => ({
  "List-Unsubscribe": `<${siteUrl(`/api/unsubscribe?t=${token}`)}>`,
  "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
});

/** Adds or re-subscribes an email. Keeps the existing token so old unsubscribe links still work. */
export async function subscribe(
  email: string,
  name: string | null,
  source: "checkout" | "account" | "footer",
) {
  await query(
    `insert into subscribers (email, name, token, source) values (lower($1), $2, $3, $4)
     on conflict (email) do update set unsubscribed_at = null, name = coalesce(subscribers.name, excluded.name)`,
    [email, name, randomBytes(16).toString("hex"), source],
  );
}

export async function unsubscribeEmail(email: string) {
  await query(
    `update subscribers set unsubscribed_at = now() where email = lower($1) and unsubscribed_at is null`,
    [email],
  );
}

export async function unsubscribeToken(token: string) {
  const [row] = await query<{ email: string }>(
    `update subscribers set unsubscribed_at = coalesce(unsubscribed_at, now()) where token = $1 returning email`,
    [token],
  );
  return row?.email;
}

export async function subscription(email: string) {
  const [row] = await query<Subscriber>(
    `select * from subscribers where email = lower($1) and unsubscribed_at is null`,
    [email],
  );
  return row;
}

export async function subscriberStats() {
  const [row] = await query<{
    active: number;
    unsubscribed: number;
    last30: number;
  }>(
    `select count(*) filter (where unsubscribed_at is null)::int as active,
            count(*) filter (where unsubscribed_at is not null)::int as unsubscribed,
            count(*) filter (where unsubscribed_at is null and subscribed_at > now() - interval '30 days')::int as last30
     from subscribers`,
  );
  return row;
}

export const listSubscribers = (limit = 200) =>
  query<Subscriber>(
    `select * from subscribers order by unsubscribed_at nulls first, subscribed_at desc limit $1`,
    [limit],
  );

export const listCampaigns = () =>
  query<Campaign>(`select * from campaigns order by created_at desc limit 50`);

function campaignEmail(
  subject: string,
  body: string,
  to: string,
  token: string,
  button?: { label: string; url: string },
): Email {
  const url = unsubscribeUrl(token);
  return {
    to,
    subject,
    ...layout({
      heading: subject,
      body,
      button,
      footer: { text: "Unsubscribe from these emails", url },
    }),
    headers: unsubscribeHeaders(token),
  };
}

/** Sends a campaign to every active subscriber and records it. */
export async function sendCampaign(
  subject: string,
  body: string,
  button?: { label: string; url: string },
) {
  const to = await query<{ email: string; token: string }>(
    `select email, token from subscribers where unsubscribed_at is null order by email`,
  );
  const id = randomBytes(8).toString("hex");
  await query(`insert into campaigns (id, subject, body) values ($1, $2, $3)`, [
    id,
    subject,
    body,
  ]);
  const sent = await sendBatch(
    to.map((s) => campaignEmail(subject, body, s.email, s.token, button)),
  );
  await query(
    `update campaigns set recipients = $2, sent_at = now() where id = $1`,
    [id, sent],
  );
  return sent;
}

/** A preview to one address. The unsubscribe link in it is a dummy. */
export async function sendCampaignTest(
  to: string,
  subject: string,
  body: string,
  button?: { label: string; url: string },
) {
  await sendBatch([
    campaignEmail(`[Test] ${subject}`, body, to, "test", button),
  ]);
}
