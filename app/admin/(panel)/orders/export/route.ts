import type { NextRequest } from "next/server";
import { isAdmin } from "@/lib/admin";
import { getZone } from "@/lib/delivery";
import {
  listOrders,
  statuses,
  statusLabel,
  type OrderStatus,
} from "@/lib/orders";
import { displayPhone } from "@/lib/validation";

// Orders as CSV for spreadsheets / accounting. Optional ?status= filter.
export async function GET(req: NextRequest) {
  if (!(await isAdmin())) return new Response("Not found", { status: 404 });
  const status = req.nextUrl.searchParams.get("status") as OrderStatus;
  const orders = await listOrders({
    status: statuses.includes(status) ? status : undefined,
    limit: 50_000,
  });

  const cell = (v: unknown) => {
    const s = v == null ? "" : v instanceof Date ? v.toISOString() : String(v);
    // Quote everything; neutralise leading characters spreadsheets treat as formulas.
    return `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
  };
  const header = [
    "Order",
    "Placed",
    "Status",
    "Customer",
    "Phone",
    "Email",
    "Zone",
    "Address",
    "Items",
    "Subtotal",
    "Delivery",
    "Total",
    "M-Pesa receipt",
    "Paid at",
    "Notes",
  ];
  const rows = orders.map((o) => [
    o.id,
    new Date(o.created_at),
    statusLabel[o.status],
    o.name,
    displayPhone(o.phone),
    o.email,
    getZone(o.zone_id)?.name ?? o.zone_id,
    o.address,
    o.items
      .map((i) => `${i.qty} x ${i.name}${i.variant ? ` (${i.variant})` : ""}`)
      .join("; "),
    o.subtotal,
    o.delivery_fee,
    o.total,
    o.mpesa_receipt,
    o.paid_at && new Date(o.paid_at),
    o.notes,
  ]);
  const csv = [header, ...rows].map((r) => r.map(cell).join(",")).join("\r\n");
  const date = new Date().toISOString().slice(0, 10);

  return new Response("﻿" + csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="orders-${status && statuses.includes(status) ? `${status}-` : ""}${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
