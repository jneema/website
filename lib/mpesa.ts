import { randomBytes } from "node:crypto";

// M-Pesa Daraja: STK push (Lipa na M-Pesa Online) + status query.
// MPESA_ENV: "sandbox" | "production" | "mock" (no network; every payment succeeds).

// Defaults to mock only in development — a production build never silently fakes payments.
const env =
  process.env.MPESA_ENV ??
  (process.env.NODE_ENV === "production" ? "production" : "mock");
const base =
  env === "production"
    ? "https://api.safaricom.co.ke"
    : "https://sandbox.safaricom.co.ke";

const cfg = () => ({
  key: process.env.MPESA_CONSUMER_KEY ?? "",
  secret: process.env.MPESA_CONSUMER_SECRET ?? "",
  shortcode: process.env.MPESA_SHORTCODE ?? "174379",
  // Till numbers: set MPESA_TRANSACTION_TYPE=CustomerBuyGoodsOnline and MPESA_PARTY_B=<till>.
  partyB: process.env.MPESA_PARTY_B ?? process.env.MPESA_SHORTCODE ?? "174379",
  type: process.env.MPESA_TRANSACTION_TYPE ?? "CustomerPayBillOnline",
  passkey: process.env.MPESA_PASSKEY ?? "",
  callbackUrl: `${process.env.MPESA_CALLBACK_URL ?? "https://example.com/api/mpesa/callback"}?secret=${process.env.MPESA_CALLBACK_SECRET ?? ""}`,
});

export const isMock = env === "mock";

let token: { value: string; expires: number } | undefined;

async function accessToken() {
  if (token && token.expires > Date.now()) return token.value;
  const { key, secret } = cfg();
  const res = await fetch(
    `${base}/oauth/v1/generate?grant_type=client_credentials`,
    {
      headers: {
        Authorization: `Basic ${Buffer.from(`${key}:${secret}`).toString("base64")}`,
      },
      cache: "no-store",
    },
  );
  if (!res.ok) {
    // Usually a wrong/empty MPESA_CONSUMER_KEY/SECRET, or sandbox keys against production (or vice versa).
    const detail = await res.text().catch(() => "");
    throw new Error(
      `M-Pesa auth failed (${res.status}, MPESA_ENV=${env}${key ? "" : ", MPESA_CONSUMER_KEY is empty"}): ${detail.slice(0, 200)}`,
    );
  }
  const data = (await res.json()) as {
    access_token: string;
    expires_in: string;
  };
  token = {
    value: data.access_token,
    expires: Date.now() + (Number(data.expires_in) - 60) * 1000,
  };
  return token.value;
}

function password() {
  const { shortcode, passkey } = cfg();
  // YYYYMMDDHHmmss in Nairobi time.
  const timestamp = new Date(Date.now() + 3 * 3600_000)
    .toISOString()
    .replace(/\D/g, "")
    .slice(0, 14);
  // Field names as Daraja expects them, so callers can spread this into the request body.
  return {
    Timestamp: timestamp,
    Password: Buffer.from(shortcode + passkey + timestamp).toString("base64"),
  };
}

async function post<T>(path: string, body: object): Promise<T> {
  const res = await fetch(`${base}${path}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${await accessToken()}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  return res.json() as Promise<T>;
}

export async function stkPush(o: {
  phone: string;
  amount: number;
  reference: string;
}) {
  if (isMock)
    return { checkoutRequestId: `mock_${randomBytes(8).toString("hex")}` };

  const c = cfg();
  const data = await post<{
    ResponseCode?: string;
    CheckoutRequestID?: string;
    errorMessage?: string;
    ResponseDescription?: string;
  }>("/mpesa/stkpush/v1/processrequest", {
    BusinessShortCode: c.shortcode,
    ...password(),
    TransactionType: c.type,
    Amount: Math.ceil(o.amount),
    PartyA: o.phone,
    PartyB: c.partyB,
    PhoneNumber: o.phone,
    CallBackURL: c.callbackUrl,
    AccountReference: o.reference.slice(0, 12),
    TransactionDesc: `Order ${o.reference}`.slice(0, 13),
  });
  if (data.ResponseCode !== "0" || !data.CheckoutRequestID) {
    throw new Error(
      data.errorMessage ??
        data.ResponseDescription ??
        "Could not start M-Pesa payment",
    );
  }
  return { checkoutRequestId: data.CheckoutRequestID };
}

export type PaymentResult = {
  state: "paid" | "failed" | "pending";
  reason?: string;
};

// Friendlier text for the common STK result codes.
const reasons: Record<string, string> = {
  "1": "Insufficient M-Pesa balance.",
  "1032": "Payment was cancelled on the phone.",
  "1037": "The phone didn't respond in time.",
  "2001": "Wrong M-Pesa PIN entered.",
};
export const reasonFor = (code: string | number, fallback: string) =>
  reasons[String(code)] ?? fallback;

export async function stkQuery(
  checkoutRequestId: string,
): Promise<PaymentResult> {
  if (isMock) return { state: "paid" };

  const data = await post<{
    ResultCode?: string | number;
    ResultDesc?: string;
    errorCode?: string;
  }>("/mpesa/stkpushquery/v1/query", {
    BusinessShortCode: cfg().shortcode,
    ...password(),
    CheckoutRequestID: checkoutRequestId,
  });
  if (data.ResultCode === undefined) return { state: "pending" }; // still processing
  if (String(data.ResultCode) === "0") return { state: "paid" };
  return {
    state: "failed",
    reason: reasonFor(data.ResultCode, data.ResultDesc ?? "Payment failed."),
  };
}
