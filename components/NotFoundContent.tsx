import Link from "next/link";
import { IoCubeOutline } from "react-icons/io5";
import { SearchBox } from "./SearchBox";

export function NotFoundContent() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 py-16 text-center">
      <span className="grid h-20 w-20 place-items-center rounded-full bg-accent/10 text-accent">
        <IoCubeOutline className="h-10 w-10" aria-hidden />
      </span>
      <h1 className="text-2xl font-bold">Page not found</h1>
      <p className="text-neutral-500">
        We couldn&apos;t find what you were looking for. Try searching instead.
      </p>
      <SearchBox className="w-full" />
      <Link
        href="/"
        className="text-sm font-medium text-accent hover:underline"
      >
        Back to home
      </Link>
    </div>
  );
}
