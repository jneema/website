import { beforeEach, describe, expect, it, vi } from "vitest";
import { query } from "@/lib/db";
import { applyCoupon, createCoupon } from "@/lib/coupons";
import {
  createOrder,
  expireUnpaid,
  getOrder,
  markFailed,
  markPaid,
  setStatus,
  startPayment,
  type Order,
} from "@/lib/orders";
import { rateLimit } from "@/lib/rate-limit";

// Emails go to the log without RESEND_API_KEY; keep test output quiet.
vi.spyOn(console, "info").mockImplementation(() => {});
vi.spyOn(console, "error").mockImplementation(() => {});

const stock = async (slug = "kettle") =>
  (
    await query<{ stock: number }>(
      `select stock from products where slug = $1`,
      [slug],
    )
  )[0].stock;
const payment = async (id: string) =>
  (
    await query<{ status: string; refund_status: string | null }>(
      `select * from payments where checkout_request_id = $1`,
      [id],
    )
  )[0];

function newOrder(
  qty: number,
  extra: Partial<Parameters<typeof createOrder>[0]> = {},
) {
  return createOrder({
    name: "Jane Wanjiku",
    phone: "254712345678",
    email: "jane@example.com",
    zone_id: "cbd",
    address: "Moi Avenue, Bazaar Plaza",
    notes: null,
    items: [{ slug: "kettle", name: "Kettle", price: 1000, qty }],
    subtotal: 1000 * qty,
    discount: 0,
    coupon_code: null,
    delivery_fee: 0,
    total: 1000 * qty,
    customer_id: null,
    marketing_opt_in: false,
    ...extra,
  });
}

async function placed(qty = 1, extra = {}) {
  const r = await newOrder(qty, extra);
  if (!r.order) throw new Error(r.error);
  return r.order;
}

/** Pretends the order's last prompt was sent `minutes` ago. */
const age = (o: Order, minutes: number) =>
  query(
    `update orders set created_at = now() - make_interval(mins => $2), payment_started_at = now() - make_interval(mins => $2) where id = $1`,
    [o.id, minutes],
  );

beforeEach(async () => {
  await query(`delete from orders`);
  await query(`delete from payments`);
  await query(`delete from coupons`);
  await query(`delete from rate_limits`);
  await query(`insert into products (slug, name, price, category, stock) values ('kettle', 'Kettle', 1000, 'kitchen', 3)
               on conflict (slug) do update set stock = 3`);
});

describe("stock reservation", () => {
  it("takes stock when the order is placed", async () => {
    await placed(2);
    expect(await stock()).toBe(1);
  });

  it("refuses an order for more than is left", async () => {
    await placed(2);
    const r = await newOrder(2);
    expect(r.error).toMatch(/Only 1 of .* left/);
    expect(await stock()).toBe(1);
  });

  it("never oversells when shoppers check out at the same time", async () => {
    const results = await Promise.all(
      Array.from({ length: 6 }, () => newOrder(1)),
    );
    expect(results.filter((r) => r.order)).toHaveLength(3);
    expect(await stock()).toBe(0);
  });

  it("counts variants of one product against the same stock", async () => {
    const r = await newOrder(0, {
      items: [
        { slug: "kettle", name: "Kettle", variant: "Red", price: 1000, qty: 2 },
        {
          slug: "kettle",
          name: "Kettle",
          variant: "Blue",
          price: 1000,
          qty: 2,
        },
      ],
    });
    expect(r.error).toBeDefined();
    expect(await stock()).toBe(3);
  });

  it("gives stock back when an unpaid order expires", async () => {
    const o = await placed(2);
    await age(o, 31);
    const expired = await expireUnpaid();
    expect(expired.map((e) => e.id)).toEqual([o.id]);
    expect((await getOrder(o.id)).status).toBe("expired");
    expect(await stock()).toBe(3);
    // Running again doesn't give it back twice.
    await expireUnpaid();
    expect(await stock()).toBe(3);
  });

  it("keeps stock for unpaid orders still within the hold", async () => {
    const o = await placed(1);
    await age(o, 10);
    expect(await expireUnpaid()).toHaveLength(0);
    expect(await stock()).toBe(2);
  });

  it("gives stock back on cancel and refuses to reopen once it's sold out", async () => {
    const o = await placed(3);
    expect(await setStatus(o.id, "cancelled")).toEqual({ error: undefined });
    expect(await stock()).toBe(3);
    await placed(3);
    const r = await setStatus(o.id, "paid");
    expect(r.error).toMatch(/sold out/);
    expect((await getOrder(o.id)).status).toBe("cancelled");
  });
});

describe("payments", () => {
  it("marks the order paid and records the receipt once", async () => {
    const o = await placed(1);
    await startPayment(o.id, "ws_1");
    expect((await markPaid("ws_1", "RCP1", 1000))?.status).toBe("paid");
    expect(await markPaid("ws_1", "RCP1", 1000)).toBeUndefined(); // callback after status query
    const after = await getOrder(o.id);
    expect(after.mpesa_receipt).toBe("RCP1");
    expect(await stock()).toBe(2); // not taken twice
    expect((await payment("ws_1")).status).toBe("paid");
  });

  it("accepts a late payment on an expired order if the stock is still there", async () => {
    const o = await placed(1);
    await startPayment(o.id, "ws_late");
    await age(o, 31);
    await expireUnpaid();
    expect(await stock()).toBe(3);
    await markPaid("ws_late", "RCP2", 1000);
    expect((await getOrder(o.id)).status).toBe("paid");
    expect(await stock()).toBe(2);
  });

  it("flags a refund when a late payment's items have sold out", async () => {
    const o = await placed(1);
    await startPayment(o.id, "ws_gone");
    await age(o, 31);
    await expireUnpaid();
    await placed(3); // someone else buys everything
    await markPaid("ws_gone", "RCP3", 1000);
    expect((await getOrder(o.id)).status).toBe("expired");
    expect((await payment("ws_gone")).refund_status).toBe("needed");
    expect(await stock()).toBe(0);
  });

  it("flags a refund when a second prompt is paid for an already paid order", async () => {
    const o = await placed(1);
    await startPayment(o.id, "ws_a");
    await markFailed("ws_a", "Timed out"); // customer retries…
    await startPayment(o.id, "ws_b");
    await markPaid("ws_b", "RCPB", 1000);
    await markPaid("ws_a", "RCPA", 1000); // …but the first prompt was paid too
    expect((await payment("ws_a")).refund_status).toBe("needed");
    expect((await payment("ws_b")).refund_status).toBeNull();
    expect(await stock()).toBe(2);
  });

  it("takes stock on payment for orders placed before reservations existed", async () => {
    const o = await placed(1);
    await query(`update orders set stock_held = false where id = $1`, [o.id]);
    await query(`update products set stock = 3 where slug = 'kettle'`);
    await startPayment(o.id, "ws_old");
    await markPaid("ws_old", null);
    expect(await stock()).toBe(2);
  });
});

describe("coupons", () => {
  it("checks minimum, limit and once-per-customer, and gives uses back on expiry", async () => {
    await createCoupon({
      code: "KARIBU",
      kind: "percent",
      value: 10,
      min_subtotal: 1500,
      max_uses: 1,
      once_per_customer: true,
      expires_at: null,
    });
    expect((await applyCoupon("karibu", 1000)).error).toMatch(/over KES 1,500/);
    expect((await applyCoupon("karibu", 2000)).discount).toBe(200);

    const o = await placed(2, {
      coupon_code: "KARIBU",
      discount: 200,
      total: 1800,
    });
    expect((await applyCoupon("KARIBU", 2000)).error).toMatch(/fully used/);
    expect((await newOrder(1, { coupon_code: "KARIBU" })).error).toMatch(
      /no longer available/,
    );
    expect(await stock()).toBe(1); // the refused order took nothing

    await age(o, 31);
    await expireUnpaid();
    expect((await applyCoupon("KARIBU", 2000, "254712345678")).discount).toBe(
      200,
    );
  });
});

describe("rate limits", () => {
  it("allows up to the limit per window", async () => {
    const hits = [];
    for (let i = 0; i < 4; i++) hits.push((await rateLimit("t:1", 3, 60)).ok);
    expect(hits).toEqual([true, true, true, false]);
    expect((await rateLimit("t:2", 3, 60)).ok).toBe(true);
  });

  it("starts a new window once the old one ends", async () => {
    await rateLimit("t:3", 1, 60);
    await query(
      `update rate_limits set reset_at = now() - interval '1 second' where key = 't:3'`,
    );
    expect((await rateLimit("t:3", 1, 60)).ok).toBe(true);
  });
});
