import type { NextRequest } from "next/server";
import { canView, getOrder } from "@/lib/orders";
import { checkPayment } from "@/lib/payments";

// Polled by the order page while waiting for payment. If Safaricom's callback
// hasn't arrived (or can't reach us, e.g. on localhost), ask Daraja directly.
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  let order = await getOrder(id);
  if (!canView(order, req.nextUrl.searchParams.get("k") ?? undefined)) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }

  if (order.status === "pending_payment") {
    await checkPayment(order);
    order = (await getOrder(id))!;
  }

  return Response.json({
    status: order.status,
    error: order.payment_error,
    receipt: order.mpesa_receipt,
    // For putting an unpaid order back in the cart ("Back to my cart" email).
    items: order.items.map((i) => ({
      slug: i.slug,
      variant: i.variant,
      qty: i.qty,
    })),
  });
}
