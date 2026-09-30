import Link from "next/link";
import {
  IoCallOutline,
  IoLocationOutline,
  IoLogoFacebook,
  IoLogoInstagram,
  IoLogoTiktok,
  IoLogoWhatsapp,
  IoMailOutline,
  IoTimeOutline,
} from "react-icons/io5";
import { Logo } from "./Logo";
import { categories, store } from "@/lib/data";

const help = ["Delivery information", "Returns & refunds", "Payment options", "Track your order", "FAQs"];
const socials = [
  { icon: IoLogoInstagram, label: "Instagram", href: "#" },
  { icon: IoLogoFacebook, label: "Facebook", href: "#" },
  { icon: IoLogoTiktok, label: "TikTok", href: "#" },
  { icon: IoLogoWhatsapp, label: "WhatsApp", href: `https://wa.me/${store.whatsapp}` },
];

export function Footer() {
  return (
    <footer className="mt-16 bg-neutral-950 text-sm text-neutral-400">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex flex-col gap-4">
          <Logo light />
          <p className="max-w-xs">{store.tagline} Kitchen, home, bath, fitness and electronics at honest prices.</p>
          <div className="flex gap-2">
            {socials.map(({ icon: Icon, label, href }) => (
              <a key={label} href={href} aria-label={label} className="grid h-9 w-9 place-items-center rounded-full bg-white/5 text-neutral-300 transition hover:bg-accent hover:text-white">
                <Icon className="h-4 w-4" aria-hidden />
              </a>
            ))}
          </div>
        </div>

        <FooterColumn title="Shop">
          {categories.map((c) => (
            <li key={c.slug}><Link href={`/category/${c.slug}`} className="hover:text-white">{c.name}</Link></li>
          ))}
        </FooterColumn>

        <FooterColumn title="Help">
          {help.map((h) => (
            <li key={h}><span className="cursor-default">{h}</span></li>
          ))}
        </FooterColumn>

        <FooterColumn title="Contact">
          <ContactRow icon={IoCallOutline}><a href={`tel:${store.phone.replace(/\s/g, "")}`} className="hover:text-white">{store.phone}</a></ContactRow>
          <ContactRow icon={IoMailOutline}><a href={`mailto:${store.email}`} className="hover:text-white">{store.email}</a></ContactRow>
          <ContactRow icon={IoLocationOutline}>{store.location}</ContactRow>
          <ContactRow icon={IoTimeOutline}>{store.hours}</ContactRow>
        </FooterColumn>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-5 text-xs sm:flex-row">
          <p>© {new Date().getFullYear()} {store.name}. All rights reserved.</p>
          <div className="flex gap-2">
            {["M-PESA", "VISA", "Mastercard", "Cash on delivery"].map((p) => (
              <span key={p} className="rounded border border-white/15 px-2 py-1 font-medium text-neutral-300">{p}</span>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="mb-4 font-semibold text-white">{title}</h3>
      <ul className="flex flex-col gap-2.5">{children}</ul>
    </div>
  );
}

function ContactRow({ icon: Icon, children }: { icon: React.ElementType; children: React.ReactNode }) {
  return (
    <li className="flex items-center gap-2.5">
      <Icon className="h-4 w-4 shrink-0 text-accent" aria-hidden />
      <span className="break-all">{children}</span>
    </li>
  );
}
