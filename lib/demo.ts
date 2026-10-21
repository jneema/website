import { randomBytes } from "node:crypto";
import { getProducts } from "./catalog";
import type { Product } from "./data";
import { query } from "./db";
import { deliveryFee, zones } from "./delivery";
import type { OrderStatus } from "./order-status";
import type { OrderItem } from "./orders";

// Sample orders for previewing the admin in development. Every demo order's
// access_key starts with "demo-", which is how they're counted and removed.
// Product stock is left untouched.

const TAG = "demo-";
const DAYS = 120;

const firstNames = [
  "Wanjiru",
  "Brian",
  "Achieng",
  "Kevin",
  "Njeri",
  "Dennis",
  "Wambui",
  "Peter",
  "Chebet",
  "Samuel",
  "Muthoni",
  "Otieno",
  "Faith",
  "James",
  "Akinyi",
  "Collins",
  "Mercy",
  "Ian",
  "Wairimu",
  "Victor",
  "Nafula",
  "Joseph",
  "Atieno",
  "Eric",
  "Nyambura",
  "Daniel",
  "Jepkoech",
  "Allan",
  "Moraa",
  "Felix",
];
const lastNames = [
  "Kamau",
  "Odhiambo",
  "Mwangi",
  "Kiprop",
  "Wanjiku",
  "Ouma",
  "Njoroge",
  "Mutua",
  "Cheruiyot",
  "Kariuki",
  "Omondi",
  "Wekesa",
  "Kimani",
  "Onyango",
  "Gitau",
  "Rotich",
  "Maina",
  "Owino",
  "Ndungu",
  "Kiplagat",
];
const streets: Record<string, string[]> = {
  cbd: [
    "Moi Avenue",
    "Kenyatta Avenue",
    "Upper Hill Road",
    "Ngara Road",
    "Limuru Road, Parklands",
  ],
  westlands: [
    "Waiyaki Way",
    "Argwings Kodhek Road",
    "Kileleshwa, Othaya Road",
    "James Gichuru Road",
    "Riverside Drive",
  ],
  eastlands: [
    "Buruburu Phase 2",
    "Donholm, Savannah Road",
    "Umoja Innercore",
    "Embakasi, Taj Mall Road",
    "South B, Mchumbi Road",
  ],
  karen: [
    "Karen Road",
    "Lang'ata Road",
    "Ngong Road, Adams",
    "Dagoretti Corner",
  ],
  "thika-road": [
    "Kasarani, Mwiki Road",
    "Roysambu, TRM Drive",
    "Githurai 45",
    "Kahawa Sukari",
  ],
  outskirts: [
    "Ruaka, Limuru Road",
    "Rongai, Kware",
    "Kitengela, Namanga Road",
    "Syokimau, Mombasa Road",
    "Ruiru, Membley",
  ],
};
const landmarks = [
  "near Naivas",
  "opposite Total petrol station",
  "next to the church",
  "behind Quickmart",
  "near the matatu stage",
  "gate B",
];
const notes = [
  "Call when you reach the gate.",
  "Leave with the caretaker if I'm not in.",
  "Please deliver after 5pm.",
  "Fragile, handle with care.",
  "WhatsApp before coming.",
];
const failures = [
  "Request cancelled by user.",
  "Insufficient M-Pesa balance.",
  "The customer didn't enter their PIN in time.",
  "DS timeout: phone could not be reached.",
];

// Real Kenyan mobile prefixes (Safaricom / Airtel), as the 3 digits after 254.
const prefixes = [
  ...Array.from({ length: 30 }, (_, i) => 700 + i),
  ...Array.from({ length: 9 }, (_, i) => 740 + i),
  757,
  758,
  759,
  768,
  769,
  ...Array.from({ length: 10 }, (_, i) => 790 + i),
  110,
  111,
  112,
  113,
  114,
  115,
  100,
  101,
  102,
];

const rand = (n: number) => Math.floor(Math.random() * n);
const pick = <T>(list: T[]) => list[rand(list.length)];
const chance = (p: number) => Math.random() < p;
const code = (n: number, chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789") =>
  Array.from(randomBytes(n), (b) => chars[b % chars.length]).join("");

function weighted<T>(items: [T, number][]): T {
  let r = Math.random() * items.reduce((s, [, w]) => s + w, 0);
  for (const [item, w] of items) if ((r -= w) < 0) return item;
  return items[items.length - 1][0];
}

function makeCustomers(n: number) {
  const phones = new Set<string>();
  return Array.from({ length: n }, () => {
    let phone: string;
    do phone = `254${pick(prefixes)}${String(rand(1e6)).padStart(6, "0")}`;
    while (phones.has(phone));
    phones.add(phone);
    const first = pick(firstNames);
    const last = pick(lastNames);
    const zone = weighted(
      zones.map(
        (z) =>
          [z, z.region === "Nairobi" && z.fee <= 250 ? 3 : 1.5] as [
            typeof z,
            number,
          ],
      ),
    );
    return {
      name: `${first} ${last}`,
      phone,
      email: chance(0.4)
        ? `${first}.${last}${rand(90) + 10}@gmail.com`.toLowerCase()
        : null,
      zone,
      address: `${pick(["Apt", "House", "Flat"])} ${rand(40) + 1}${pick(["A", "B", "C", ""])}, ${pick(streets[zone.id] ?? ["Nairobi"])}, ${pick(landmarks)}`,
    };
  });
}

function makeItems(products: Product[]): OrderItem[] {
  // Cheaper things sell more often; best sellers get a boost.
  const pool = products.map(
    (p) =>
      [p, (p.tags?.includes("best-seller") ? 2 : 1) / Math.sqrt(p.price)] as [
        Product,
        number,
      ],
  );
  const lines = new Map<string, OrderItem>();
  for (
    let n = weighted([
      [1, 6],
      [2, 3],
      [3, 1.5],
      [4, 0.5],
    ]);
    lines.size < n;
  ) {
    const p = weighted(pool);
    const variant = p.variants ? pick(p.variants) : undefined;
    const key = p.slug + variant;
    if (lines.has(key)) break;
    lines.set(key, {
      slug: p.slug,
      name: p.name,
      variant,
      price: p.price,
      qty:
        p.price < 2500
          ? weighted([
              [1, 6],
              [2, 3],
              [3, 1],
            ])
          : 1,
    });
  }
  return [...lines.values()];
}

/** Status for an order placed `hours` ago: recent ones are still moving, old ones settled. */
function statusFor(hours: number): OrderStatus {
  if (hours < 1)
    return weighted([
      ["pending_payment", 3],
      ["paid", 6],
      ["failed", 1],
    ]);
  if (hours < 24)
    return weighted([
      ["paid", 5],
      ["dispatched", 3],
      ["delivered", 1],
      ["failed", 1],
    ]);
  if (hours < 72)
    return weighted([
      ["dispatched", 2],
      ["delivered", 7],
      ["failed", 0.8],
      ["cancelled", 0.5],
    ]);
  return weighted([
    ["delivered", 90],
    ["failed", 6],
    ["cancelled", 2.5],
    ["pending_payment", 1.5],
  ]);
}

/** A time on Nairobi day `daysAgo` (UTC+3, no DST), weighted to shopping hours. */
function placedAt(daysAgo: number, now: Date) {
  const nairobi = new Date(now.getTime() + 3 * 3600_000);
  const hour = weighted([
    [7, 1],
    [8, 2],
    [9, 3],
    [10, 3],
    [11, 3],
    [12, 4],
    [13, 4],
    [14, 3],
    [15, 3],
    [16, 3],
    [17, 4],
    [18, 5],
    [19, 6],
    [20, 6],
    [21, 4],
    [22, 2],
  ]);
  const t = Date.UTC(
    nairobi.getUTCFullYear(),
    nairobi.getUTCMonth(),
    nairobi.getUTCDate() - daysAgo,
    hour - 3,
    rand(60),
    rand(60),
  );
  return t < now.getTime()
    ? new Date(t)
    : new Date(now.getTime() - rand(3 * 3600_000));
}

export async function demoOrderCount() {
  const [row] = await query<{ n: number }>(
    `select count(*)::int as n from orders where access_key like '${TAG}%'`,
  );
  return row.n;
}

export async function clearDemoData() {
  await query(`delete from orders where access_key like '${TAG}%'`);
}

export async function loadDemoData() {
  const products = await getProducts();
  if (!products.length) throw new Error("Add some products first.");
  await clearDemoData();

  const now = new Date();
  // A small group of regulars places a share of orders; the rest come from a
  // large pool of mostly one-time shoppers, like a real shop.
  const regulars = makeCustomers(35).map(
    (c, i) =>
      [c, 1 / (i + 1) ** 0.6] as [
        ReturnType<typeof makeCustomers>[number],
        number,
      ],
  );
  const shoppers = makeCustomers(600);

  let made = 0;
  for (let d = DAYS - 1; d >= 0; d--) {
    const growth = 1.5 + 4 * ((DAYS - d) / DAYS); // business picking up over the period
    const day = new Date(now.getTime() - d * 86400_000).getUTCDay();
    const weekend = day === 0 || day === 6 ? 1.35 : 1;
    const count = Math.max(
      0,
      Math.round(growth * weekend + (Math.random() - 0.5) * 3),
    );

    for (let i = 0; i < count; i++) {
      const c = chance(0.4) ? weighted(regulars) : pick(shoppers);
      const created = placedAt(d, now);
      const status = statusFor((now.getTime() - created.getTime()) / 3600_000);
      const items = makeItems(products);
      const subtotal = items.reduce((s, it) => s + it.price * it.qty, 0);
      const fee = deliveryFee(c.zone, subtotal);
      const paid =
        status === "paid" ||
        status === "dispatched" ||
        status === "delivered" ||
        (status === "cancelled" && chance(0.5));
      const sent = status !== "pending_payment" || chance(0.7);

      await query(
        `insert into orders (id, access_key, created_at, name, phone, email, zone_id, address, notes, items, subtotal, delivery_fee, total,
           status, checkout_request_id, payment_attempts, payment_error, mpesa_receipt, paid_at)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::text::jsonb, $11, $12, $13, $14, $15, $16, $17, $18, $19)`,
        [
          "SC" + code(8),
          TAG + randomBytes(12).toString("hex"),
          created,
          c.name,
          c.phone,
          c.email,
          c.zone.id,
          c.address,
          chance(0.15) ? pick(notes) : null,
          JSON.stringify(items),
          subtotal,
          fee,
          subtotal + fee,
          status,
          sent
            ? `ws_CO_${code(14, "0123456789")}${randomBytes(4).toString("hex")}`
            : null,
          status === "failed" ? rand(2) + 1 : sent ? 1 : 0,
          status === "failed" ? pick(failures) : null,
          paid ? "T" + code(9, "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789") : null,
          paid ? new Date(created.getTime() + (40 + rand(140)) * 1000) : null,
        ],
      );
      made++;
    }
  }
  return made;
}
