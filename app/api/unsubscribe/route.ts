import type { NextRequest } from "next/server";
import { unsubscribeToken } from "@/lib/marketing";

// One-click unsubscribe (RFC 8058): Gmail, Outlook etc. POST here from the List-Unsubscribe header.
export async function POST(req: NextRequest) {
  await unsubscribeToken(req.nextUrl.searchParams.get("t") ?? "");
  return new Response(null, { status: 204 });
}
