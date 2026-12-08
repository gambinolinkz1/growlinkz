import { beforeEach, describe, expect, it, vi } from "vitest";

const { db, initializeTransaction } = vi.hoisted(() => ({
  db: {
    rateLimitEvent: { count: vi.fn(), create: vi.fn() },
    nameCheck: { findUnique: vi.fn() },
    servicePrice: { findMany: vi.fn() },
    order: { create: vi.fn() },
    payment: { updateMany: vi.fn() },
  },
  initializeTransaction: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/server/db", () => ({ db }));
vi.mock("@sentry/nextjs", () => ({ captureMessage: vi.fn() }));
vi.mock("@/inngest/client", () => ({ inngest: { send: vi.fn() } }));
vi.mock("@/server/integrations/paystack/initialize-transaction", () => ({
  initializeTransaction,
}));

import { placeOrder } from "./orders";

const context = { ip: "10.0.0.1", origin: "https://growlinkz.test" };
const input = {
  checkId: "check_1",
  services: ["CAC_BUSINESS_NAME" as const, "SCUML" as const],
  shownTotalKobo: 6_000_000,
  name: "Ada Obi",
  email: "ada@example.com",
  phone: "08031234567",
  acceptTerms: true as const,
};

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("PAYSTACK_SECRET_KEY", "sk_test_unit");
  db.rateLimitEvent.count.mockResolvedValue(0);
  db.nameCheck.findUnique.mockResolvedValue({
    id: "check_1",
    firstName: "Sweetcrumb Bakes",
    backupName: "Crumbly Bakes",
    businessType: "BUSINESS_NAME",
    description: "We bake cakes",
    scumlCategoryId: null,
  });
  db.servicePrice.findMany.mockResolvedValue([
    {
      key: "CAC_BUSINESS_NAME",
      label: "CAC",
      description: "",
      priceKobo: 3_500_000,
    },
    { key: "SCUML", label: "SCUML", description: "", priceKobo: 2_500_000 },
  ]);
  db.order.create.mockResolvedValue({ number: 1 });
  initializeTransaction.mockResolvedValue("https://checkout.paystack.com/abc");
  return () => vi.unstubAllEnvs();
});

describe("placeOrder", () => {
  it("charges the database prices, with names from the check", async () => {
    await expect(placeOrder(input, context)).resolves.toBe(
      "https://checkout.paystack.com/abc",
    );
    const { data } = db.order.create.mock.calls[0][0];
    expect(data).toMatchObject({
      firstName: "Sweetcrumb Bakes",
      totalKobo: 6_000_000,
      payments: { create: { amountKobo: 6_000_000 } },
    });
    expect(initializeTransaction).toHaveBeenCalledWith(
      expect.objectContaining({
        amountKobo: 6_000_000,
        reference: data.payments.create.reference,
        callbackUrl: "https://growlinkz.test/start/order/success",
      }),
    );
  });

  it("refuses a total that isn't ours", async () => {
    await expect(
      placeOrder({ ...input, shownTotalKobo: 100 }, context),
    ).rejects.toThrow("prices just changed");
    expect(db.order.create).not.toHaveBeenCalled();
  });

  it("refuses an unknown name check and a missing registration", async () => {
    await expect(
      placeOrder({ ...input, services: ["SCUML"] }, context),
    ).rejects.toThrow();
    db.nameCheck.findUnique.mockResolvedValue(null);
    await expect(placeOrder(input, context)).rejects.toThrow("name check");
    expect(db.order.create).not.toHaveBeenCalled();
  });

  it("takes no orders without a key", async () => {
    vi.stubEnv("PAYSTACK_SECRET_KEY", "");
    await expect(placeOrder(input, context)).rejects.toThrow("WhatsApp");
  });

  it("only sells prices the owner has saved once keys are live", async () => {
    await placeOrder(input, context);
    expect(db.servicePrice.findMany.mock.calls[0][0].where).toEqual({
      active: true,
    });
    vi.stubEnv("PAYSTACK_SECRET_KEY", "sk_live_unit");
    await placeOrder(input, context);
    expect(db.servicePrice.findMany.mock.calls[1][0].where).toEqual({
      active: true,
      updatedByUserId: { not: null },
    });
  });

  it("marks the payment failed if Paystack can't start it", async () => {
    initializeTransaction.mockRejectedValue(new Error("down"));
    await expect(placeOrder(input, context)).rejects.toThrow("down");
    expect(db.payment.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({ data: { status: "FAILED" } }),
    );
  });
});
