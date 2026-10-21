import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { IoSearchOutline } from "react-icons/io5";
import { Field } from "@/components/Field";
import { PageHeader } from "@/components/PageHeader";
import { ValidatedForm } from "@/components/ValidatedForm";
import { getOrder, orderUrl } from "@/lib/orders";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { normalizePhone } from "@/lib/validation";

export const metadata: Metadata = { title: "Track your order" };

async function track(form: FormData) {
  "use server";
  // Stops anyone guessing order numbers for a phone.
  if (!(await rateLimit(`track:${await clientIp()}`, 15, 900)).ok)
    redirect("/track?error=busy");
  const id = String(form.get("order") ?? "")
    .trim()
    .toUpperCase();
  const phone = normalizePhone(String(form.get("phone") ?? ""));
  const order = id && phone ? await getOrder(id) : undefined;
  if (!order || order.phone !== phone) redirect("/track?error=1");
  redirect(orderUrl(order));
}

export default async function TrackPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6">
      <PageHeader
        title="Track your order"
        crumbs={[{ label: "Track order" }]}
      />
      <ValidatedForm
        action={track}
        className="flex flex-col gap-4 rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6"
      >
        <p className="text-sm text-neutral-600">
          Enter the order number from your confirmation and the phone number you
          paid with.
        </p>
        <Field
          label="Order number"
          name="order"
          rule="order"
          placeholder="SCXXXXXXXX"
          autoCapitalize="characters"
          required
        />
        <Field
          label="Phone number"
          name="phone"
          rule="phone"
          type="tel"
          inputMode="tel"
          placeholder="0712 345 678"
          required
        />
        {error && (
          <p
            role="alert"
            className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
          >
            {error === "busy"
              ? "Too many searches. Please wait a few minutes and try again."
              : "We couldn't find an order with those details."}
          </p>
        )}
        <button className="flex items-center justify-center gap-2 rounded-xl bg-accent py-3 font-semibold text-white hover:brightness-110">
          <IoSearchOutline className="h-4 w-4" aria-hidden /> Find my order
        </button>
      </ValidatedForm>
    </div>
  );
}
