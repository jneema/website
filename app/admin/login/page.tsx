import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { IoCubeOutline } from "react-icons/io5";
import { isAdmin } from "@/lib/admin";
import { store } from "@/lib/data";
import { login } from "../actions";
import { buttonClass, inputClass } from "../_components/ui";

export const metadata: Metadata = {
  title: "Admin sign in",
  robots: { index: false },
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; wait?: string }>;
}) {
  if (!process.env.ADMIN_PASSWORD) {
    return (
      <p className="grid min-h-dvh place-items-center p-4 text-center text-neutral-500">
        Admin is disabled. Set ADMIN_PASSWORD to enable it.
      </p>
    );
  }
  if (await isAdmin()) redirect("/admin");
  const { error, wait } = await searchParams;
  const minutes = Math.max(1, Math.ceil(Number(wait) / 60) || 1);

  return (
    <div className="grid min-h-dvh place-items-center p-4">
      <form
        action={login}
        className="flex w-full max-w-sm flex-col gap-4 rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm sm:p-8"
      >
        <div className="mb-2 flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-accent text-white">
            <IoCubeOutline className="h-5 w-5" aria-hidden />
          </span>
          <div className="leading-tight">
            <h1 className="font-bold">{store.name} Admin</h1>
            <p className="text-xs text-neutral-500">
              Sign in to manage your store
            </p>
          </div>
        </div>
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Username
          <input
            name="username"
            autoComplete="username"
            required
            autoFocus
            className={inputClass}
          />
        </label>
        <div className="flex flex-col gap-1.5">
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Password
            <input
              name="password"
              type="password"
              autoComplete="current-password"
              required
              aria-invalid={!!error}
              className={inputClass}
            />
          </label>
          {wait ? (
            <p role="alert" className="text-xs text-red-600">
              Too many sign-in attempts. Try again in {minutes}{" "}
              {minutes === 1 ? "minute" : "minutes"}.
            </p>
          ) : (
            error && (
              <p role="alert" className="text-xs text-red-600">
                Wrong username or password.
              </p>
            )
          )}
        </div>
        <button className={`${buttonClass.primary} mt-1 py-2.5`}>
          Sign in
        </button>
      </form>
    </div>
  );
}
