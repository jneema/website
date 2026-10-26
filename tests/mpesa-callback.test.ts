import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

// The route's collaborators, so each test controls what Safaricom "says".
const mpesa = vi.hoisted(() => ({ stkQuery: vi.fn() }));
const orders = vi.hoisted(() => ({
  getByCheckoutId: vi.fn(),
  markPaid: vi.fn(),
  markFailed: vi.fn(),
}));
vi.mock("@/lib/mpesa", async (actual) => ({
  ...(await actual<typeof import("@/lib/mpesa")>()),
  stkQuery: mpesa.stkQuery,
}));
vi.mock("@/lib/orders", () => orders);

vi.stubEnv("MPESA_CALLBACK_SECRET", "s3cret");
vi.spyOn(console, "error").mockImplementation(() => {});

const { POST } = await import("@/app/api/mpesa/callback/route");

const success = {
  Body: {
    stkCallback: {
      CheckoutRequestID: "ws_1",
      ResultCode: 0,
      ResultDesc: "Processed",
      CallbackMetadata: {
        Item: [
          { Name: "Amount", Value: 1000 },
          { Name: "MpesaReceiptNumber", Value: "RCP1" },
        ],
      },
    },
  },
};
const call = (body: object, secret = "s3cret") =>
  POST(
    new NextRequest(`http://shop.test/api/mpesa/callback?secret=${secret}`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
  );

beforeEach(() => {
  vi.clearAllMocks();
  orders.getByCheckoutId.mockResolvedValue({ id: "SC1", total: 1000 });
});

describe("M-Pesa callback", () => {
  it("rejects a callback without the secret", async () => {
    expect((await call(success, "wrong")).status).toBe(401);
    expect(orders.markPaid).not.toHaveBeenCalled();
  });

  it("marks paid only once Safaricom confirms it", async () => {
    mpesa.stkQuery.mockResolvedValue({ state: "paid" });
    await call(success);
    expect(mpesa.stkQuery).toHaveBeenCalledWith("ws_1");
    expect(orders.markPaid).toHaveBeenCalledWith("ws_1", "RCP1", 1000);
  });

  it("ignores a forged success that Safaricom says failed", async () => {
    mpesa.stkQuery.mockResolvedValue({ state: "failed", reason: "Cancelled" });
    await call(success);
    expect(orders.markPaid).not.toHaveBeenCalled();
    expect(orders.markFailed).toHaveBeenCalledWith("ws_1", "Cancelled");
  });

  it("leaves the order pending while Safaricom can't confirm yet", async () => {
    mpesa.stkQuery.mockResolvedValue({ state: "pending" });
    await call(success);
    mpesa.stkQuery.mockRejectedValue(new Error("network"));
    const res = await call(success);
    expect(res.status).toBe(200); // still acknowledged, so Safaricom doesn't retry forever
    expect(orders.markPaid).not.toHaveBeenCalled();
    expect(orders.markFailed).not.toHaveBeenCalled();
  });

  it("ignores a success with the wrong amount or no metadata", async () => {
    mpesa.stkQuery.mockResolvedValue({ state: "paid" });
    orders.getByCheckoutId.mockResolvedValue({ id: "SC1", total: 1500 });
    await call(success);
    const { CallbackMetadata: _, ...bare } = success.Body.stkCallback;
    orders.getByCheckoutId.mockResolvedValue({ id: "SC1", total: 1000 });
    await call({ Body: { stkCallback: bare } });
    expect(orders.markPaid).not.toHaveBeenCalled();
    expect(orders.markFailed).not.toHaveBeenCalled();
  });

  it("settles a resent callback once without asking Safaricom again", async () => {
    orders.getByCheckoutId.mockResolvedValue({
      id: "SC1",
      total: 1000,
      paid_checkout_id: "ws_1",
      mpesa_receipt: "RCP1",
    });
    await call(success);
    expect(mpesa.stkQuery).not.toHaveBeenCalled();
    expect(orders.markPaid).not.toHaveBeenCalled();
  });

  it("still saves the receipt when a status query got there first", async () => {
    mpesa.stkQuery.mockResolvedValue({ state: "paid" });
    orders.getByCheckoutId.mockResolvedValue({
      id: "SC1",
      total: 1000,
      paid_checkout_id: "ws_1",
      mpesa_receipt: null,
    });
    await call(success);
    expect(orders.markPaid).toHaveBeenCalledWith("ws_1", "RCP1", 1000);
  });

  it("fails an order only when Safaricom confirms the failure", async () => {
    const failure = {
      Body: {
        stkCallback: {
          CheckoutRequestID: "ws_1",
          ResultCode: 1032,
          ResultDesc: "Request cancelled by user",
        },
      },
    };
    mpesa.stkQuery.mockResolvedValue({ state: "paid" });
    await call(failure); // forged: the money landed
    expect(orders.markFailed).not.toHaveBeenCalled();
    expect(orders.markPaid).toHaveBeenCalledWith("ws_1", null, undefined);

    mpesa.stkQuery.mockRejectedValue(new Error("network"));
    await call(failure);
    expect(orders.markFailed).not.toHaveBeenCalled();

    mpesa.stkQuery.mockResolvedValue({ state: "failed", reason: "Cancelled" });
    await call(failure);
    expect(orders.markFailed).toHaveBeenCalledWith("ws_1", "Cancelled");
  });
});
