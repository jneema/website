import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { IoCheckmarkCircle, IoMailUnreadOutline } from "react-icons/io5";
import { store } from "@/lib/data";
import { unsubscribeToken } from "@/lib/marketing";

export const metadata: Metadata = {
  title: "Unsubscribe",
  robots: { index: false },
};

async function unsubscribe(form: FormData) {
  "use server";
  await unsubscribeToken(String(form.get("t") ?? ""));
  redirect("/unsubscribe?done=1");
}

// Linked from every marketing email. Opening the link doesn't unsubscribe (mail scanners open links);
// the button does. Email apps' one-click unsubscribe POSTs to /api/unsubscribe instead.
export default async function UnsubscribePage({
  searchParams,
}: {
  searchParams: Promise<{ t?: string; done?: string }>;
}) {
  const { t, done } = await searchParams;
  if (done) {
    return (
      <div className="mx-auto flex w-full max-w-md flex-col items-center gap-4 py-12 text-center">
        <IoCheckmarkCircle className="h-12 w-12 text-emerald-500" aria-hidden />
        <h1 className="text-2xl font-bold">You&apos;re unsubscribed</h1>
        <p className="text-sm text-neutral-500">
          You won&apos;t get offers from us any more. Changed your mind? Tick
          the box in your account or at checkout.
        </p>
        <Link href="/" className="text-sm text-accent hover:underline">
          Back to the shop
        </Link>
      </div>
    );
  }
  return (
    <div className="mx-auto flex w-full max-w-md flex-col items-center gap-4 py-12 text-center">
      <IoMailUnreadOutline className="h-12 w-12 text-neutral-300" aria-hidden />
      <h1 className="text-2xl font-bold">
        Unsubscribe from {store.name} emails?
      </h1>
      <p className="text-sm text-neutral-500">
        You&apos;ll stop getting offers and reminders. Order receipts and
        delivery updates still come.
      </p>
      {t ? (
        <form action={unsubscribe}>
          <input type="hidden" name="t" value={t} />
          <UnsubscribeButton />
        </form>
      ) : (
        <p className="text-sm text-red-600">
          This link is incomplete. Use the link from the email.
        </p>
      )}
      <Link href="/" className="text-sm text-accent hover:underline">
        Back to the shop
      </Link>
    </div>
  );
}

function UnsubscribeButton() {
  return (
    <button className="rounded-xl bg-neutral-900 px-6 py-3 font-semibold text-white hover:bg-neutral-700">
      Unsubscribe
    </button>
  );
}
