import type { NextRequest } from "next/server";
import { stkQuery } from "@/lib/mpesa";
import { canView, getOrder, markFailed, markPaid, touchChecked } from "@/lib/orders";

// Polled by the order page while waiting for payment. If Safaricom's callback
// hasn't arrived (or can't reach us, e.g. on localhost), ask Daraja directly.
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let order = await getOrder(id);
  if (!canView(order, req.nextUrl.searchParams.get("k") ?? undefined)) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }

  const stale = !order.checked_at || Date.now() - new Date(order.checked_at).getTime() > 8000;
  if (order.status === "pending_payment" && order.checkout_request_id && stale) {
    await touchChecked(order.id);
    try {
      const result = await stkQuery(order.checkout_request_id);
      if (result.state === "paid") await markPaid(order.checkout_request_id, null);
      if (result.state === "failed") await markFailed(order.checkout_request_id, result.reason ?? "Payment failed.");
    } catch (e) {
      console.error("STK query failed", order.id, e);
    }
    order = (await getOrder(id))!;
  }

  return Response.json({ status: order.status, error: order.payment_error, receipt: order.mpesa_receipt });
}
