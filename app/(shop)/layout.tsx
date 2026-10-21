import { StoreShell } from "@/components/StoreShell";

export default function ShopLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <StoreShell>{children}</StoreShell>;
}
