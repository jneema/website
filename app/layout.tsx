import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { CartProvider } from "@/components/CartProvider";
import { TopLoader } from "@/components/TopLoader";
import { store } from "@/lib/data";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: {
    default: `${store.name} — ${store.tagline}`,
    template: `%s | ${store.name}`,
  },
  description:
    "Kitchen, home, bath, fitness and electronics supplies with fast delivery.",
};

export const viewport: Viewport = { themeColor: "#f26b1d" };

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={inter.variable}>
      <body>
        <TopLoader />
        <CartProvider>{children}</CartProvider>
      </body>
    </html>
  );
}
