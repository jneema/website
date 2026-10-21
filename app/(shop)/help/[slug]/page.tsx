import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { IoLogoWhatsapp } from "react-icons/io5";
import { PageHeader } from "@/components/PageHeader";
import { store } from "@/lib/data";
import { helpPages } from "@/lib/pages";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(helpPages).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: helpPages[(await params).slug]?.title };
}

export default async function HelpPage({ params }: Props) {
  const page = helpPages[(await params).slug];
  if (!page) notFound();

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <PageHeader
        title={page.title}
        crumbs={[{ label: "Help" }, { label: page.title }]}
      />
      {page.intro && <p className="-mt-2 text-neutral-600">{page.intro}</p>}
      <div className="divide-y divide-neutral-200 rounded-2xl border border-neutral-200 bg-white">
        {page.sections.map((s) => (
          <section key={s.heading} className="p-5 sm:p-6">
            <h2 className="font-semibold">{s.heading}</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-neutral-600">
              {s.body}
            </p>
          </section>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <span className="text-neutral-500">Still need help?</span>
        <a
          href={`https://wa.me/${store.whatsapp}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 font-medium text-emerald-700 hover:underline"
        >
          <IoLogoWhatsapp className="h-4 w-4" aria-hidden /> WhatsApp us
        </a>
        <span className="text-neutral-300">·</span>
        <Link href="/track" className="font-medium text-accent hover:underline">
          Track an order
        </Link>
      </div>
    </div>
  );
}
