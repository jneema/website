import { timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";
import { reasonFor, stkQuery } from "@/lib/mpesa";
import {
  getByCheckoutId,
  markFailed,
  markPaid,
  markUnderpaid,
} from "@/lib/orders";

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

  let order = await getByCheckoutId(cb.CheckoutRequestID);
  if (!order) {
    // A fast callback can beat us saving the CheckoutRequestID after the STK push. Give it a moment.
    await new Promise((r) => setTimeout(r, 2000));
    order = await getByCheckoutId(cb.CheckoutRequestID);
  }
  if (!order) {
    console.error(
      "M-Pesa callback for unknown CheckoutRequestID",
      cb.CheckoutRequestID,
      cb.ResultCode,
    );
    return ack();
  }

  if (cb.ResultCode === 0) {
    // Never take the payload's word for a payment: confirm it with Safaricom. If they
    // can't confirm yet, leave it pending; checkPayment settles it shortly after.
    const confirmed = await stkQuery(cb.CheckoutRequestID).catch((e) => {
      console.error("STK query after callback failed", order.id, e);
      return null;
    });
    if (confirmed?.state === "failed") {
      console.error(
        "M-Pesa success callback not confirmed by Safaricom",
        order.id,
        cb.CheckoutRequestID,
      );
      await markFailed(
        cb.CheckoutRequestID,
        confirmed.reason ?? "Payment failed.",
      );
      return ack();
    }
    if (confirmed?.state !== "paid") return ack();

    const meta = Object.fromEntries(
      (cb.CallbackMetadata?.Item ?? []).map((i) => [i.Name, i.Value]),
    );
    const receipt = meta.MpesaReceiptNumber
      ? String(meta.MpesaReceiptNumber)
      : null;
    if (Number(meta.Amount) >= order.total) {
      await markPaid(cb.CheckoutRequestID, receipt, Number(meta.Amount));
    } else {
      console.error(
        "M-Pesa amount mismatch",
        order.id,
        meta.Amount,
        order.total,
      );
      await markUnderpaid(
        cb.CheckoutRequestID,
        receipt,
        Number(meta.Amount),
        order.total,
      );
    }
  } else {
    await markFailed(
      cb.CheckoutRequestID,
      reasonFor(cb.ResultCode, cb.ResultDesc),
    );
  }
  return ack();
}
