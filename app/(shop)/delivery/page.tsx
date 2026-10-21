import type { Metadata } from "next";
import {
  IoLocationOutline,
  IoLogoWhatsapp,
  IoTimeOutline,
} from "react-icons/io5";
import { PageHeader } from "@/components/PageHeader";
import { formatPrice, store } from "@/lib/data";
import {
  feeLabel,
  freeThreshold,
  freeZones,
  regions,
  servedRegions,
  zones,
} from "@/lib/delivery";

export const metadata: Metadata = { title: "Delivery information" };

export default function DeliveryPage() {
  return (
    <>
      <PageHeader
        title="Delivery information"
        crumbs={[{ label: "Delivery" }]}
      />

      <div className="-mt-4 flex flex-col gap-2 text-neutral-600 sm:-mt-6">
        <p>
          We currently deliver across {servedRegions.join(", ")}.{" "}
          {freeZones.length > 0 && (
            <>
              Delivery to {freeZones.map((z) => z.name).join(", ")} is always
              free.{" "}
            </>
          )}
          Elsewhere, orders over {formatPrice(store.freeDeliveryOver)} ship
          free. Pick your area at checkout to see the exact fee.
        </p>
      </div>

      {regions.map((region) => (
        <section key={region} className="flex flex-col gap-4">
          <h2 className="text-xl font-semibold">{region}</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {zones
              .filter((z) => z.region === region)
              .map((z) => {
                const free = freeThreshold(z);
                return (
                  <article
                    key={z.id}
                    className="flex flex-col gap-3 rounded-2xl border border-neutral-200 bg-white p-5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="flex items-center gap-1.5 font-semibold">
                        <IoLocationOutline
                          className="h-4 w-4 text-accent"
                          aria-hidden
                        />{" "}
                        {z.name}
                      </h3>
                      <span
                        className={`shrink-0 font-bold ${z.fee ? "" : "text-emerald-600"}`}
                      >
                        {feeLabel(z)}
                      </span>
                    </div>
                    <p className="text-sm text-neutral-500">
                      {z.areas.join(" · ")}
                    </p>
                    <div className="mt-auto flex flex-wrap gap-2 text-xs">
                      <span className="flex items-center gap-1 rounded-full bg-neutral-100 px-2.5 py-1 font-medium">
                        <IoTimeOutline className="h-3.5 w-3.5" aria-hidden />{" "}
                        {z.eta}
                      </span>
                      {free !== null && (
                        <span className="rounded-full bg-emerald-50 px-2.5 py-1 font-medium text-emerald-700">
                          Free over {formatPrice(free)}
                        </span>
                      )}
                    </div>
                  </article>
                );
              })}
          </div>
        </section>
      ))}

      <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-neutral-200 bg-white p-5 sm:flex-row sm:items-center">
        <div>
          <p className="font-semibold">Outside these areas?</p>
          <p className="text-sm text-neutral-500">
            We&apos;re expanding soon. Message us and we&apos;ll try to arrange
            delivery.
          </p>
        </div>
        <a
          href={`https://wa.me/${store.whatsapp}`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2 rounded-xl bg-[#25D366] px-5 py-2.5 text-sm font-semibold text-white hover:brightness-105"
        >
          <IoLogoWhatsapp className="h-5 w-5" aria-hidden /> Ask on WhatsApp
        </a>
      </div>
    </>
  );
}
