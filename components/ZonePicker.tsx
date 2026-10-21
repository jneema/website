"use client";

import Link from "next/link";
import { useState } from "react";
import {
  IoAlertCircle,
  IoLocationOutline,
  IoTimeOutline,
} from "react-icons/io5";
import { useCart } from "./CartProvider";
import { feeLabel, getZone, regions, zones } from "@/lib/delivery";

// `required` makes it part of form validation (checkout); the cart uses it as an estimate.
export function ZonePicker({
  required,
  error,
}: {
  required?: boolean;
  error?: string;
}) {
  const { zoneId, setZone } = useCart();
  const zone = getZone(zoneId);
  const [touched, setTouched] = useState(false);
  const shown =
    required && !zone && (touched || error)
      ? (error ?? "Choose your delivery area.")
      : undefined;

  return (
    <div className="flex flex-col gap-2">
      <label
        htmlFor="zone"
        className="flex items-center justify-between text-sm font-medium"
      >
        <span className="flex items-center gap-1.5">
          <IoLocationOutline className="h-4 w-4 text-accent" aria-hidden />{" "}
          Delivery area
        </span>
        <Link
          href="/delivery"
          className="text-xs font-normal text-accent hover:underline"
        >
          See all areas
        </Link>
      </label>
      <select
        id="zone"
        value={zone?.id ?? ""}
        onChange={(e) => setZone(e.target.value)}
        onBlur={() => setTouched(true)}
        onInvalid={(e) => {
          e.preventDefault();
          setTouched(true);
        }}
        required={required}
        aria-invalid={!!shown}
        aria-describedby="zone-msg"
        className={`w-full rounded-lg border bg-white px-3 py-2.5 text-sm outline-none focus:ring-4 ${
          shown
            ? "border-red-400 bg-red-50/30 focus:ring-red-100"
            : "border-neutral-300 focus:border-accent focus:ring-accent/10"
        }`}
      >
        <option value="" disabled>
          Select your area…
        </option>
        {regions.map((region) => (
          <optgroup key={region} label={region}>
            {zones
              .filter((z) => z.region === region)
              .map((z) => (
                <option key={z.id} value={z.id}>
                  {z.name} — {feeLabel(z)}
                </option>
              ))}
          </optgroup>
        ))}
      </select>
      {shown && (
        <p
          id="zone-msg"
          role="alert"
          className="flex items-center gap-1.5 text-xs text-red-600"
        >
          <IoAlertCircle className="h-3.5 w-3.5" aria-hidden /> {shown}
        </p>
      )}
      {zone && (
        <p
          id="zone-msg"
          className="flex items-start gap-1.5 text-xs text-neutral-500"
        >
          <IoTimeOutline className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden />
          <span>
            <span className="font-medium text-neutral-700">{zone.eta}</span> ·{" "}
            {zone.areas.join(", ")}
          </span>
        </p>
      )}
    </div>
  );
}
