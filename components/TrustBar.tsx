import {
  IoCardOutline,
  IoCarOutline,
  IoChatbubbleEllipsesOutline,
  IoRefreshOutline,
} from "react-icons/io5";
import { formatPrice, store } from "@/lib/data";
import { servedRegions } from "@/lib/delivery";

const items = [
  {
    icon: IoCarOutline,
    title: `Same-day in ${servedRegions[0]}`,
    text: `Free over ${formatPrice(store.freeDeliveryOver)}`,
  },
  {
    icon: IoCardOutline,
    title: "Pay with M-Pesa",
    text: "Secure STK push checkout",
  },
  {
    icon: IoRefreshOutline,
    title: "Easy returns",
    text: "7-day hassle-free returns",
  },
  {
    icon: IoChatbubbleEllipsesOutline,
    title: "Real support",
    text: store.hours,
  },
];

export function TrustBar() {
  return (
    <section className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-200 lg:grid-cols-4">
      {items.map(({ icon: Icon, title, text }) => (
        <div
          key={title}
          className="flex items-center gap-3 bg-white p-4 sm:p-5"
        >
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-accent/10 text-accent">
            <Icon className="h-5 w-5" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold">{title}</p>
            <p className="truncate text-xs text-neutral-500">{text}</p>
          </div>
        </div>
      ))}
    </section>
  );
}
