import { store } from "./data";

// Email through Resend's HTTP API (https://resend.com). Without RESEND_API_KEY, emails are
// printed to the server log instead, so sign-in codes still work in development.

export type Email = {
  to: string;
  subject: string;
  html: string;
  text: string;
  headers?: Record<string, string>;
};

const from = () =>
  process.env.EMAIL_FROM || `${store.name} <onboarding@resend.dev>`;

export const emailConfigured = () => !!process.env.RESEND_API_KEY;

export const siteUrl = (path = "") =>
  `${(process.env.SITE_URL || "http://localhost:3000").replace(/\/$/, "")}${path}`;

async function resend(path: string, body: unknown) {
  const res = await fetch(`https://api.resend.com${path}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  if (!res.ok)
    throw new Error(
      `Resend ${res.status}: ${(await res.text().catch(() => "")).slice(0, 300)}`,
    );
}

const payload = (e: Email) => ({
  from: from(),
  to: [e.to],
  subject: e.subject,
  html: e.html,
  text: e.text,
  headers: e.headers,
});

/** Sends one email. Throws on failure; callers that mustn't fail use `sendQuietly`. */
export async function sendEmail(e: Email) {
  if (!emailConfigured()) {
    console.info(`[email to ${e.to}] ${e.subject}\n${e.text}`);
    return;
  }
  await resend("/emails", payload(e));
}

/** For notifications that shouldn't break the flow they're part of (payments, status changes). */
export async function sendQuietly(e: Email) {
  try {
    await sendEmail(e);
  } catch (err) {
    console.error("Email failed", e.to, e.subject, err);
  }
}

/** Up to 100 per request, as Resend's batch endpoint allows. Returns how many were sent. */
export async function sendBatch(emails: Email[]) {
  let sent = 0;
  for (let i = 0; i < emails.length; i += 100) {
    const chunk = emails.slice(i, i + 100);
    if (emailConfigured()) await resend("/emails/batch", chunk.map(payload));
    else chunk.forEach((e) => console.info(`[email to ${e.to}] ${e.subject}`));
    sent += chunk.length;
  }
  return sent;
}

const esc = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );

/**
 * A simple branded email from plain-text paragraphs (blank line between them). An optional
 * button and footer note (e.g. an unsubscribe link) go below.
 */
export function layout(o: {
  heading: string;
  body: string;
  button?: { label: string; url: string };
  footer?: { text: string; url?: string };
}): Pick<Email, "html" | "text"> {
  const paragraphs = o.body.trim().split(/\n\s*\n/);
  const html = `<!doctype html><html><body style="margin:0;background:#f5f5f5;font-family:Arial,Helvetica,sans-serif;color:#171717">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:12px">
<tr><td style="padding:24px 28px 0;font-size:18px;font-weight:bold;color:#2f49d1">${esc(store.name)}</td></tr>
<tr><td style="padding:16px 28px 8px"><h1 style="margin:0 0 12px;font-size:22px">${esc(o.heading)}</h1>
${paragraphs.map((p) => `<p style="margin:0 0 14px;font-size:15px;line-height:1.5">${esc(p).replace(/\n/g, "<br>")}</p>`).join("\n")}
${o.button ? `<p style="margin:20px 0"><a href="${esc(o.button.url)}" style="display:inline-block;background:#2f49d1;color:#ffffff;text-decoration:none;font-weight:bold;padding:12px 22px;border-radius:8px">${esc(o.button.label)}</a></p>` : ""}
</td></tr>
<tr><td style="padding:16px 28px 24px;font-size:12px;color:#737373;border-top:1px solid #eeeeee">${esc(store.name)} · ${esc(store.location)} · ${esc(store.phone)}${
    o.footer
      ? `<br>${o.footer.url ? `<a href="${esc(o.footer.url)}" style="color:#737373">${esc(o.footer.text)}</a>` : esc(o.footer.text)}`
      : ""
  }</td></tr>
</table></td></tr></table></body></html>`;
  const text = [
    o.heading,
    "",
    o.body.trim(),
    o.button ? `\n${o.button.label}: ${o.button.url}` : "",
    o.footer
      ? `\n${o.footer.text}${o.footer.url ? `: ${o.footer.url}` : ""}`
      : "",
  ].join("\n");
  return { html, text };
}
