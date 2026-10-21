import Link from "next/link";
import { IoCubeOutline } from "react-icons/io5";
import { store } from "@/lib/data";

export function Logo({ light }: { light?: boolean }) {
  return (
    <Link
      href="/"
      className="flex shrink-0 items-center gap-2"
      aria-label={`${store.name} home`}
    >
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-accent text-white">
        <IoCubeOutline className="h-5 w-5" aria-hidden />
      </span>
      <span
        className={`text-lg font-bold tracking-tight ${light ? "text-white" : ""}`}
      >
        {store.name}
      </span>
    </Link>
  );
}
