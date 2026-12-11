import { beforeEach, describe, expect, it, vi } from "vitest";

const { db, send, initializeTransaction } = vi.hoisted(() => ({
  db: {
    rateLimitEvent: { count: vi.fn(), create: vi.fn() },
    servicePrice: { findMany: vi.fn() },
    order: { findUnique: vi.fn() },
    payment: { create: vi.fn(), updateMany: vi.fn() },
    logoDesign: {
      create: vi.fn(),
      updateMany: vi.fn(),
      findUniqueOrThrow: vi.fn(),
    },
  },
  send: vi.fn(),
  initializeTransaction: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/server/db", () => ({ db }));
vi.mock("@sentry/nextjs", () => ({ captureMessage: vi.fn() }));
vi.mock("@/inngest/client", () => ({ inngest: { send } }));
vi.mock("@/server/integrations/paystack/initialize-transaction", () => ({
  initializeTransaction,
}));

import { LOGO_TERMS } from "@/config/order-terms";
import { testLogo } from "@/lib/logo/test-config";
import { NotFoundError } from "@/server/errors";

import { addLogoToOrder } from "./logo-orders";

const context = { ip: "10.0.0.1", origin: "https://growlinkz.test" };
const input = {
  token: "f".repeat(64),
  config: testLogo(),
  shownPriceKobo: 3_000_000,
  acceptedTerms: [LOGO_TERMS.version],
};
const CAC = { key: "CAC_LTD", label: "CAC", priceKobo: 1 };
const LOGO = { key: "LOGO", label: "Logo", priceKobo: 3_000_000 };
const order = {
  id: "o1",
  number: 7,
  status: "DOCUMENTS_NEEDED",
  items: [CAC],
  description: "We rent apartments",
  customerEmail: "ada@example.com",
  firstName: "Crestgate Homes",
  backupName: "Keystone Homes",
  firstNameDecision: null,
  backupNameDecision: null,
  logoDesign: null as object | null,
};

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("PAYSTACK_SECRET_KEY", "sk_test_unit");
  vi.stubEnv("IP_HASH_SECRET", "test-secret");
  db.rateLimitEvent.count.mockResolvedValue(0);
  db.servicePrice.findMany.mockResolvedValue([{ ...LOGO, description: "" }]);
  db.order.findUnique.mockResolvedValue(order);
  db.logoDesign.create.mockResolvedValue({ id: "design_1", version: 1 });
  db.logoDesign.updateMany.mockResolvedValue({ count: 1 });
  initializeTransaction.mockResolvedValue("https://checkout.paystack.com/x");
  return () => vi.unstubAllEnvs();
});

describe("addLogoToOrder", () => {
  it("sells the logo at our price and makes no files yet", async () => {
    await expect(addLogoToOrder(input, context)).resolves.toEqual({
      status: "pay",
      url: "https://checkout.paystack.com/x",
    });
    expect(db.logoDesign.create.mock.calls[0][0].data.status).toBe("DRAFT");
    expect(db.payment.create.mock.calls[0][0].data).toMatchObject({
      orderId: "o1",
      amountKobo: 3_000_000,
      addOn: { items: [LOGO] },
    });
    expect(send).not.toHaveBeenCalled();
  });

  it("is free when the order already includes a logo", async () => {
    db.order.findUnique.mockResolvedValue({ ...order, items: [CAC, LOGO] });
    await expect(addLogoToOrder(input, context)).resolves.toEqual({
      status: "added",
    });
    expect(db.payment.create).not.toHaveBeenCalled();
    expect(send).toHaveBeenCalledOnce();
  });

  it("can be tried again when the files couldn't be requested", async () => {
    db.order.findUnique.mockResolvedValue({ ...order, items: [CAC, LOGO] });
    send.mockRejectedValue(new Error("Inngest is down"));
    await expect(addLogoToOrder(input, context)).rejects.toThrow("Inngest");
    expect(db.logoDesign.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({ data: { status: "DRAFT" } }),
    );
  });

  it("refuses a changed price and missing terms", async () => {
    await expect(
      addLogoToOrder({ ...input, shownPriceKobo: 1 }, context),
    ).rejects.toThrow("price just changed");
    await expect(
      addLogoToOrder({ ...input, acceptedTerms: [] }, context),
    ).rejects.toThrow("accept the terms");
    expect(db.logoDesign.create).not.toHaveBeenCalled();
    expect(db.payment.create).not.toHaveBeenCalled();
  });

  it.each(["PENDING_PAYMENT", "REFUNDED", "CANCELLED"])(
    "is not found on a %s order",
    async (status) => {
      db.order.findUnique.mockResolvedValue({ ...order, status });
      await expect(addLogoToOrder(input, context)).rejects.toThrow(
        NotFoundError,
      );
    },
  );

  it.each(["PAID", "DELIVERED"])(
    "can't change a logo that is %s",
    async (status) => {
      db.order.findUnique.mockResolvedValue({
        ...order,
        items: [CAC, LOGO],
        logoDesign: { config: testLogo(), status },
      });
      await expect(addLogoToOrder(input, context)).rejects.toThrow(
        "already being made",
      );
      expect(db.logoDesign.updateMany).not.toHaveBeenCalled();
    },
  );
});
