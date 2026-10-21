"use client";

import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useState, useTransition } from "react";
import { IoHeart, IoHeartOutline } from "react-icons/io5";
import { toggleWishlist } from "@/app/(shop)/account/actions";

// Saved products for the signed-in customer, so every heart on the page agrees.
type Wishlist = {
  signedIn: boolean;
  saved: Set<string>;
  toggle: (slug: string) => void;
};

const WishlistContext = createContext<Wishlist | null>(null);

export function WishlistProvider({
  signedIn,
  initial,
  children,
}: {
  signedIn: boolean;
  initial: string[];
  children: React.ReactNode;
}) {
  const [saved, setSaved] = useState(() => new Set(initial));
  const [, start] = useTransition();
  const router = useRouter();
  const path = usePathname();

  const toggle = (slug: string) => {
    if (!signedIn)
      return router.push(`/account/login?next=${encodeURIComponent(path)}`);
    const on = !saved.has(slug);
    // Update at once; put it back if the server says we're signed out after all.
    setSaved((s) => {
      const next = new Set(s);
      if (on) next.add(slug);
      else next.delete(slug);
      return next;
    });
    start(async () => {
      const r = await toggleWishlist(slug, on);
      if (!r.signedIn)
        router.push(`/account/login?next=${encodeURIComponent(path)}`);
    });
  };

  return (
    <WishlistContext.Provider value={{ signedIn, saved, toggle }}>
      {children}
    </WishlistContext.Provider>
  );
}

export function WishlistButton({
  slug,
  name,
  large,
}: {
  slug: string;
  name: string;
  large?: boolean;
}) {
  const ctx = useContext(WishlistContext);
  if (!ctx) return null;
  const on = ctx.saved.has(slug);
  const Icon = on ? IoHeart : IoHeartOutline;
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault(); // cards wrap the image in a link
        ctx.toggle(slug);
      }}
      aria-pressed={on}
      aria-label={on ? `Remove ${name} from saved items` : `Save ${name}`}
      title={on ? "Saved" : "Save for later"}
      className={
        large
          ? `flex h-12 items-center gap-2 rounded-lg border px-3.5 text-sm font-semibold transition sm:px-4 ${on ? "border-accent/40 bg-accent/5 text-accent" : "border-neutral-300 bg-white hover:border-neutral-900"}`
          : `grid h-9 w-9 place-items-center rounded-full bg-white/90 shadow-sm backdrop-blur transition hover:scale-110 ${on ? "text-accent" : "text-neutral-500 hover:text-neutral-900"}`
      }
    >
      <Icon className={large ? "h-5 w-5" : "h-[18px] w-[18px]"} aria-hidden />
      {/* Just the heart on phones, so it fits beside the cart button. */}
      {large && (
        <span className="max-sm:sr-only">{on ? "Saved" : "Save for later"}</span>
      )}
    </button>
  );
}
