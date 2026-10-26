import { permanentRedirect } from "next/navigation";

// Saved items moved to /saved so guests can use them too.
export default function OldWishlistPage() {
  permanentRedirect("/saved");
}
