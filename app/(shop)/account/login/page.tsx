import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/PageHeader";
import { getCustomer, safeNext } from "@/lib/customers";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = {
  title: "Sign in",
  robots: { index: false },
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const next = safeNext((await searchParams).next);
  if (await getCustomer()) redirect(next);
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6">
      <PageHeader title="Sign in" crumbs={[{ label: "Sign in" }]} />
      <LoginForm next={next} />
      <p className="text-center text-sm text-neutral-500">
        Just checking an order? See{" "}
        <Link
          href="/orders"
          className="font-medium text-accent hover:underline"
        >
          orders on this device
        </Link>{" "}
        or{" "}
        <Link href="/track" className="font-medium text-accent hover:underline">
          track one
        </Link>
        .
      </p>
    </div>
  );
}
