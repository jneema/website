import { IoLogoWhatsapp } from "react-icons/io5";
import { store } from "@/lib/data";

export function WhatsAppButton() {
  return (
    <a
      href={`https://wa.me/${store.whatsapp}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with us on WhatsApp"
      className="fixed bottom-20 right-4 z-20 grid h-14 w-14 place-items-center rounded-full bg-[#25D366] text-white shadow-lg transition hover:scale-105 md:bottom-6 md:right-6"
    >
      <IoLogoWhatsapp className="h-7 w-7" aria-hidden />
    </a>
  );
}
