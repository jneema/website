import type { NextRequest } from "next/server";
import { maintenance } from "@/lib/payments";

// Scheduled upkeep (vercel.json "crons"): settle lost M-Pesa callbacks, expire unpaid orders
// so their stock goes back on sale, and send abandoned-checkout emails. Vercel sends
// `Authorization: Bearer $CRON_SECRET`. The same work also runs after checkouts and admin visits.
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  return Response.json(await maintenance());
}
