// Bare layout: no storefront header/footer in admin.
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <main className="mx-auto flex min-h-dvh w-full max-w-7xl flex-col gap-10 px-4 py-6 sm:py-8">{children}</main>;
}
