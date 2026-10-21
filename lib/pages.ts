import { formatPrice, store } from "./data";

// Content for /help/[slug]. Review the policy wording with your own terms before launch.

export type HelpPage = {
  title: string;
  intro?: string;
  sections: { heading: string; body: string }[];
};

export const helpPages: Record<string, HelpPage> = {
  payment: {
    title: "Paying with M-Pesa",
    intro:
      "We accept M-Pesa through a secure STK push — you never have to type a paybill or till number.",
    sections: [
      {
        heading: "How it works",
        body: "Place your order and enter your M-Pesa number. A prompt appears on your phone within a few seconds. Enter your M-Pesa PIN and you'll see the confirmation on the order page straight away.",
      },
      {
        heading: "Didn't get the prompt?",
        body: "Make sure your phone is on and unlocked, and that the number is registered for M-Pesa. From the order page you can resend the prompt. If it still doesn't arrive, message us on WhatsApp with your order number.",
      },
      {
        heading: "Is my payment safe?",
        body: "Payments go directly through Safaricom. We never see or store your M-Pesa PIN.",
      },
    ],
  },
  returns: {
    title: "Returns & refunds",
    sections: [
      {
        heading: "7-day returns",
        body: "If something isn't right, you can return it within 7 days of delivery. Items must be unused and in their original packaging.",
      },
      {
        heading: "Damaged or wrong items",
        body: "Tell us within 48 hours of delivery and we'll collect the item and send a replacement or refund you at no cost.",
      },
      {
        heading: "How refunds are paid",
        body: "Refunds are sent back to the M-Pesa number you paid with, usually within 2 working days of us receiving the item.",
      },
      {
        heading: "Items we can't take back",
        body: "For hygiene reasons, opened personal care products and underwear can't be returned unless faulty.",
      },
    ],
  },
  faq: {
    title: "Frequently asked questions",
    sections: [
      {
        heading: "Where do you deliver?",
        body: "Across Nairobi and its outskirts. See the delivery page for areas, fees and times. We're expanding to more towns soon.",
      },
      {
        heading: "How much is delivery?",
        body: `It depends on your area and is shown at checkout. Orders over ${formatPrice(store.freeDeliveryOver)} get free delivery.`,
      },
      {
        heading: "How do I pay?",
        body: "With M-Pesa. You'll get a prompt on your phone right after placing your order.",
      },
      {
        heading: "How do I track my order?",
        body: "Use the link on your order confirmation, or go to Track your order and enter your order number and phone number.",
      },
      {
        heading: "Can I change or cancel my order?",
        body: `Message us on WhatsApp or call ${store.phone} as soon as possible. We can change or cancel anything that hasn't been dispatched.`,
      },
    ],
  },
  privacy: {
    title: "Privacy policy",
    intro: `How ${store.name} handles your personal data, in line with Kenya's Data Protection Act, 2019.`,
    sections: [
      {
        heading: "What we collect",
        body: "Your name, phone number, optional email, delivery address and order details — only what we need to deliver your order.",
      },
      {
        heading: "How we use it",
        body: "To process payments, deliver orders, and contact you about your order. We don't sell your data or send marketing without your consent.",
      },
      {
        heading: "Who we share it with",
        body: "Safaricom (to process M-Pesa payments) and our delivery riders (your name, phone and address only).",
      },
      {
        heading: "Your rights",
        body: `You can ask to see, correct or delete your data at any time by emailing ${store.email}.`,
      },
    ],
  },
  terms: {
    title: "Terms of service",
    sections: [
      {
        heading: "Orders",
        body: "An order is confirmed once payment is received. If an item becomes unavailable after you pay, we'll refund it in full.",
      },
      {
        heading: "Prices",
        body: "All prices are in Kenyan Shillings and include VAT where applicable. Delivery fees are shown at checkout before you pay.",
      },
      {
        heading: "Delivery",
        body: "Delivery times are estimates. We'll contact you on your phone number if there's a delay.",
      },
      { heading: "Returns", body: "See our returns & refunds policy." },
    ],
  },
};
