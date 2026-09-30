import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { CartProvider } from "@/components/CartProvider";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { MobileNav } from "@/components/MobileNav";
import { TopLoader } from "@/components/TopLoader";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { store } from "@/lib/data";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: { default: `${store.name} — ${store.tagline}`, template: `%s | ${store.name}` },
  description: "Kitchen, home, bath, fitness and electronics supplies with fast delivery.",
};

export const viewport: Viewport = { themeColor: "#f26b1d" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="flex min-h-dvh flex-col pb-16 md:pb-0">
        <TopLoader />
        <CartProvider>
          <Header />
          <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-10 px-4 py-6 sm:gap-14 sm:py-8">{children}</main>
          <Footer />
          <WhatsAppButton />
          <MobileNav />
        </CartProvider>
      </body>
    </html>
  );
}
