import { Footer } from "./Footer";
import { Header } from "./Header";
import { MobileNav } from "./MobileNav";
import { WhatsAppButton } from "./WhatsAppButton";

// Storefront chrome: header, footer, phone tab bar and WhatsApp button.
export function StoreShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col pb-16 md:pb-0">
      <Header />
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-10 px-4 py-6 sm:gap-14 sm:py-8">{children}</main>
      <Footer />
      <WhatsAppButton />
      <MobileNav />
    </div>
  );
}
