import { NotFoundContent } from "@/components/NotFoundContent";
import { StoreShell } from "@/components/StoreShell";

// Unmatched URLs render outside the (shop) layout, so add the store chrome here.
export default function NotFound() {
  return (
    <StoreShell>
      <NotFoundContent />
    </StoreShell>
  );
}
