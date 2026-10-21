import { IoSearchOutline } from "react-icons/io5";

export function SearchBox({
  className = "",
  defaultValue,
}: {
  className?: string;
  defaultValue?: string;
}) {
  return (
    <form action="/search" role="search" className={`relative ${className}`}>
      <IoSearchOutline
        className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400"
        aria-hidden
      />
      <input
        name="q"
        type="search"
        defaultValue={defaultValue}
        placeholder="Search for kettles, duvets, headphones…"
        aria-label="Search products"
        className="w-full rounded-full border border-neutral-200 bg-neutral-100 py-2.5 pl-11 pr-4 text-sm outline-none transition focus:border-accent focus:bg-white focus:ring-4 focus:ring-accent/10"
      />
    </form>
  );
}
