import { timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";
import { stkQuery } from "@/lib/mpesa";
import { getByCheckoutId, markFailed, markPaid } from "@/lib/orders";

type Callback = {
  Body?: {
    stkCallback?: {
      CheckoutRequestID: string;
      ResultCode: number;
      ResultDesc: string;
      CallbackMetadata?: { Item: { Name: string; Value?: string | number }[] };
    };
  };
};

const ack = () => Response.json({ ResultCode: 0, ResultDesc: "Accepted" });

function validSecret(given: string | null) {
  const secret = process.env.MPESA_CALLBACK_SECRET;
  if (!secret || !given || given.length !== secret.length) return false;
  return timingSafeEqual(Buffer.from(given), Buffer.from(secret));
}

// Safaricom posts the STK result here (MPESA_CALLBACK_URL?secret=MPESA_CALLBACK_SECRET).
export async function POST(req: NextRequest) {
  if (!validSecret(req.nextUrl.searchParams.get("secret"))) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const cb = ((await req.json().catch(() => null)) as Callback | null)?.Body
    ?.stkCallback;
  if (!cb?.CheckoutRequestID)
    return Response.json({ error: "Bad request" }, { status: 400 });
  const id = cb.CheckoutRequestID;

  let order = await getByCheckoutId(id);
  if (!order) {
    // A fast callback can beat us saving the CheckoutRequestID after the STK push. Give it a moment.
    await new Promise((r) => setTimeout(r, 2000));
    order = await getByCheckoutId(id);
  }
  if (!order) {
    console.error(
      "M-Pesa callback for unknown CheckoutRequestID",
      id,
      cb.ResultCode,
    );
    return ack();
  }
  // Safaricom resends callbacks; this one is already settled, receipt and all.
  if (order.paid_checkout_id === id && order.mpesa_receipt) return ack();

  let receipt: string | null = null;
  let amount: number | undefined;
  if (cb.ResultCode === 0) {
    const meta = Object.fromEntries(
      (cb.CallbackMetadata?.Item ?? []).map((i) => [i.Name, i.Value]),
    );
    // STK charges exactly what we asked for, so a success without a receipt or with
    // another amount isn't Safaricom's. Ignore it rather than fail or flag the order.
    if (
      !meta.MpesaReceiptNumber ||
      Number(meta.Amount) !== Math.ceil(order.total)
    ) {
      console.error(
        "M-Pesa success callback with bad metadata",
        order.id,
        id,
        meta.Amount,
      );
      return ack();
    }
    receipt = String(meta.MpesaReceiptNumber);
    amount = Number(meta.Amount);
  }

  // Never take the payload's word for it, success or failure: ask Safaricom. If they
  // can't answer yet, leave it pending; checkPayment settles it shortly after.
  const confirmed = await stkQuery(id).catch((e) => {
    console.error("STK query after callback failed", order.id, e);
    return null;
  });
  if (confirmed?.state === "paid") {
    await markPaid(id, receipt, amount);
  } else if (confirmed?.state === "failed") {
    if (cb.ResultCode === 0)
      console.error("M-Pesa success callback not confirmed", order.id, id);
    await markFailed(id, confirmed.reason ?? "Payment failed.");
  }
  return ack();
}
