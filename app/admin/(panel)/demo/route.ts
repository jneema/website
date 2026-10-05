import { revalidatePath } from "next/cache";
import { isAdmin } from "@/lib/admin";
import { clearDemoData, demoOrderCount, loadDemoData } from "@/lib/demo";

// Development-only sample data, driven from the browser console while signed in:
//   await fetch("/admin/demo", { method: "POST" })    // load (replaces earlier demo orders)
//   await fetch("/admin/demo", { method: "DELETE" })  // remove
// Runs inside the app so it shares the dev server's database connection.

async function guard() {
  return process.env.NODE_ENV !== "production" && (await isAdmin());
}

export async function POST() {
  if (!(await guard())) return new Response("Not found", { status: 404 });
  const orders = await loadDemoData();
  revalidatePath("/", "layout");
  return Response.json({ orders });
}

export async function DELETE() {
  if (!(await guard())) return new Response("Not found", { status: 404 });
  const removed = await demoOrderCount();
  await clearDemoData();
  revalidatePath("/", "layout");
  return Response.json({ removed });
}
