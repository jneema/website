"use client";

import { createContext, useContext, useState, useTransition } from "react";
import { IoHeart, IoHeartOutline } from "react-icons/io5";
import { toggleWishlist } from "@/app/(shop)/account/actions";
import { NavLink } from "./NavLink";

// Saved products (account or guest cookie), so every heart on the page agrees.
type Wishlist = {
  saved: Set<string>;
  toggle: (slug: string) => void;
};

const WishlistContext = createContext<Wishlist | null>(null);

export function WishlistProvider({
  initial,
  children,
}: {
  initial: string[];
  children: React.ReactNode;
}) {
  const [saved, setSaved] = useState(() => new Set(initial));
  const [, start] = useTransition();
  // A new list from the server (e.g. guest saves merged on sign-in) replaces ours.
  const [lastInitial, setLastInitial] = useState(initial);
  if (initial.join() !== lastInitial.join()) {
    setLastInitial(initial);
    setSaved(new Set(initial));
  }

  const toggle = (slug: string) => {
    const on = !saved.has(slug);
    // Update at once; the server catches up in the background.
    setSaved((s) => {
      const next = new Set(s);
      if (on) next.add(slug);
      else next.delete(slug);
      return next;
    });
    start(() => toggleWishlist(slug, on));
  };

  return (
    <WishlistContext.Provider value={{ saved, toggle }}>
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
        <span className="max-sm:sr-only">
          {on ? "Saved" : "Save for later"}
        </span>
      )}
    </button>
  );
}

/** Header link to saved items, with a live count like the cart's. */
export function SavedLink() {
  const count = useContext(WishlistContext)?.saved.size ?? 0;
  return (
    <NavLink
      href="/saved"
      aria-label={`Saved items, ${count}`}
      className="relative flex items-center gap-2 rounded-full px-3 py-2 text-sm font-medium transition hover:bg-neutral-100 aria-[current=page]:bg-accent/10 aria-[current=page]:text-accent"
    >
      <IoHeartOutline className="h-6 w-6" aria-hidden />
      <span className="hidden lg:inline">Saved</span>
      {count > 0 && (
        <span className="absolute left-6 top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1 text-[11px] font-semibold text-white ring-2 ring-white">
          {count}
        </span>
      )}
    </NavLink>
  );
}
