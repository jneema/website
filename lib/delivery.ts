import { formatPrice, store } from "./data";

// Delivery zones. To expand, add rows with a new `region` (e.g. "Mombasa") —
// the cart picker and delivery page group by region automatically.
// Fees are placeholders: set your real rates.

export type Zone = {
  id: string;
  region: string;
  name: string;
  fee: number;
  eta: string;
  areas: string[];
  freeOver?: number | null; // overrides store.freeDeliveryOver; null = never free
};

export const zones: Zone[] = [
  {
    id: "cbd",
    region: "Nairobi",
    name: "CBD & Upper Hill",
    fee: 0,
    freeOver: null,
    eta: "Same day",
    areas: ["CBD", "Upper Hill", "Ngara", "Parklands"],
  },
  {
    id: "westlands",
    region: "Nairobi",
    name: "Westlands & Kilimani",
    fee: 250,
    eta: "Same day",
    areas: [
      "Westlands",
      "Kilimani",
      "Kileleshwa",
      "Lavington",
      "Hurlingham",
      "Riverside",
    ],
  },
  {
    id: "eastlands",
    region: "Nairobi",
    name: "Eastlands",
    fee: 250,
    eta: "Same day",
    areas: ["Buruburu", "Donholm", "Umoja", "Embakasi", "South B", "South C"],
  },
  {
    id: "karen",
    region: "Nairobi",
    name: "Karen & Lang'ata",
    fee: 350,
    eta: "Next day",
    areas: ["Karen", "Lang'ata", "Ngong Road", "Dagoretti"],
  },
  {
    id: "thika-road",
    region: "Nairobi",
    name: "Thika Road",
    fee: 350,
    eta: "Next day",
    areas: ["Kasarani", "Roysambu", "Ruaraka", "Githurai", "Kahawa"],
  },
  {
    id: "outskirts",
    region: "Nairobi",
    name: "Nairobi Outskirts",
    fee: 450,
    eta: "1–2 days",
    areas: [
      "Ruaka",
      "Kikuyu",
      "Rongai",
      "Kitengela",
      "Syokimau",
      "Ruiru",
      "Juja",
    ],
  },
  // Free option for paying a tiny real amount to test M-Pesa end to end. Never in a production build.
  ...(process.env.NODE_ENV !== "production"
    ? [
        {
          id: "test-pickup",
          region: "Testing",
          name: "Test pickup (dev only)",
          fee: 0,
          eta: "—",
          areas: ["Local testing"],
          freeOver: null,
        },
      ]
    : []),
];

export const getZone = (id?: string) => zones.find((z) => z.id === id);

export const regions = [...new Set(zones.map((z) => z.region))];

export const freeThreshold = (zone: Zone) =>
  zone.freeOver === undefined ? store.freeDeliveryOver : zone.freeOver;

export function deliveryFee(zone: Zone, subtotal: number) {
  const free = freeThreshold(zone);
  return free !== null && subtotal >= free ? 0 : zone.fee;
}

export const feeLabel = (z: Zone) => (z.fee ? formatPrice(z.fee) : "Free");

// For customer-facing copy ("we deliver across…", "free in X"). Leaves out the dev-only test option.
const realZones = zones.filter((z) => z.id !== "test-pickup");
export const servedRegions = [...new Set(realZones.map((z) => z.region))];
export const freeZones = realZones.filter((z) => z.fee === 0);
export const minFee = Math.min(
  ...realZones.filter((z) => z.fee > 0).map((z) => z.fee),
);
