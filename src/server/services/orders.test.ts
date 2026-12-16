import { beforeEach, describe, expect, it, vi } from "vitest";

const { db, initializeTransaction } = vi.hoisted(() => ({
  db: {
    rateLimitEvent: { count: vi.fn(), create: vi.fn() },
    nameCheck: { findUnique: vi.fn() },
    servicePrice: { findMany: vi.fn() },
    order: { create: vi.fn() },
    payment: { updateMany: vi.fn() },
    logoDesign: { findUnique: vi.fn() },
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

import { testLogo } from "@/lib/logo/test-config";

import {
  BUNDLE_TERMS,
  CARD_TERMS,
  LOGO_TERMS,
  ORDER_TERMS,
} from "@/config/order-terms";

import { placeOrder } from "./orders";

const context = { ip: "10.0.0.1", origin: "https://growlinkz.test" };
const input = {
  kind: "registration" as const,
  checkId: "check_1",
  services: ["CAC_BUSINESS_NAME" as const, "SCUML" as const],
  shownTotalKobo: 6_000_000,
  name: "Ada Obi",
  email: "ada@example.com",
  phone: "08031234567",
  acceptedTerms: [ORDER_TERMS.version],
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
      termsVersion: ORDER_TERMS.version,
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

  it("needs the terms of everything in the bundle, and stores them all", async () => {
    db.servicePrice.findMany.mockResolvedValue([
      { key: "STARTER", label: "Starter", description: "", priceKobo: 7 },
    ]);
    const bundle = {
      ...input,
      services: ["STARTER" as const],
      shownTotalKobo: 7,
    };
    // Only the registration's: the logo and card terms are missing.
    await expect(placeOrder(bundle, context)).rejects.toThrow("accept them");
    expect(db.order.create).not.toHaveBeenCalled();
    const acceptedTerms = [
      BUNDLE_TERMS,
      ORDER_TERMS,
      LOGO_TERMS,
      CARD_TERMS,
    ].map(({ version }) => version);
    await placeOrder({ ...bundle, acceptedTerms }, context);
    expect(db.order.create.mock.calls[0][0].data.termsVersion).toBe(
      acceptedTerms.join("+"),
    );
  });

  it.each([
    [
      "what each part of the bundle cost",
      [35, 30, 20],
      [
        { key: "CAC_BUSINESS_NAME", label: "CAC", priceKobo: 3_088_200 },
        { key: "LOGO", label: "Logo", priceKobo: 2_647_100 },
        { key: "BUSINESS_CARD", label: "Cards", priceKobo: 1_764_700 },
      ],
    ],
    ["no split, but the order, if a price is missing", [35, 30], undefined],
  ])("stores %s", async (_name, thousands, parts) => {
    const starter = { key: "STARTER", label: "Starter", priceKobo: 7_500_000 };
    const all = [
      { key: "CAC_BUSINESS_NAME", label: "CAC" },
      { key: "LOGO", label: "Logo" },
      { key: "BUSINESS_CARD", label: "Cards" },
    ];
    const rows = thousands.map((naira, i) => ({
      ...all[i],
      priceKobo: naira * 100_000,
    }));
    // Only the bundle is on sale; the parts are looked up for the split.
    db.servicePrice.findMany.mockImplementation(async ({ where }) =>
      where.key ? rows : [{ ...starter, description: "" }],
    );
    const acceptedTerms = [
      BUNDLE_TERMS,
      ORDER_TERMS,
      LOGO_TERMS,
      CARD_TERMS,
    ].map(({ version }) => version);
    await placeOrder(
      {
        ...input,
        services: ["STARTER"],
        shownTotalKobo: 7_500_000,
        acceptedTerms,
      },
      context,
    );
    const { data } = db.order.create.mock.calls[0][0];
    expect(data.totalKobo).toBe(7_500_000);
    expect(data.items).toEqual([parts ? { ...starter, parts } : starter]);
  });

  it("refuses terms that changed since the page was opened", async () => {
    await expect(
      placeOrder({ ...input, acceptedTerms: ["2020-01-01"] }, context),
    ).rejects.toThrow("terms just changed");
    expect(db.order.create).not.toHaveBeenCalled();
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

describe("placeOrder with a logo", () => {
  const logoDesignId = "8b0c6a64-0a51-4c5e-9b1e-0a51c6a64b0c";
  const withLogo = {
    ...input,
    acceptedTerms: [ORDER_TERMS.version, LOGO_TERMS.version],
    services: ["CAC_BUSINESS_NAME" as const, "LOGO" as const],
    shownTotalKobo: 6_500_000,
    logoDesignId,
  };

  beforeEach(() => {
    db.servicePrice.findMany.mockResolvedValue([
      { key: "CAC_BUSINESS_NAME", label: "CAC", priceKobo: 3_500_000 },
      { key: "SCUML", label: "SCUML", priceKobo: 2_500_000 },
      { key: "LOGO", label: "Logo", priceKobo: 3_000_000 },
    ]);
    db.logoDesign.findUnique.mockResolvedValue({
      id: logoDesignId,
      config: testLogo(),
      status: "DRAFT",
    });
  });

  it("copies the draft onto the order", async () => {
    await placeOrder(withLogo, context);
    expect(db.order.create.mock.calls[0][0].data.logoDesign).toEqual({
      create: { config: testLogo(), customerEmail: "ada@example.com" },
    });
  });

  it("leaves it out when no logo is ordered", async () => {
    await placeOrder({ ...input, logoDesignId }, context);
    expect(db.order.create.mock.calls[0][0].data).not.toHaveProperty(
      "logoDesign",
    );
  });
});

describe("placeOrder for a logo on its own", () => {
  const logoDesignId = "8b0c6a64-0a51-4c5e-9b1e-0a51c6a64b0c";
  const logoOnly = {
    kind: "branding" as const,
    businessName: "Mama Ola Kitchen",
    services: ["LOGO" as const],
    logoDesignId,
    shownTotalKobo: 3_000_000,
    name: "Ada Obi",
    email: "ada@example.com",
    phone: "+2348031234567",
    acceptedTerms: [LOGO_TERMS.version, CARD_TERMS.version],
  };

  beforeEach(() => {
    db.servicePrice.findMany.mockResolvedValue([
      { key: "CAC_BUSINESS_NAME", label: "CAC", priceKobo: 3_500_000 },
      { key: "LOGO", label: "Logo", priceKobo: 3_000_000 },
      { key: "BUSINESS_CARD", label: "Cards", priceKobo: 2_000_000 },
    ]);
    db.logoDesign.findUnique.mockResolvedValue({
      id: logoDesignId,
      config: testLogo(),
      status: "DRAFT",
    });
  });

  it("needs no name check, and charges for the logo only", async () => {
    await placeOrder(logoOnly, context);
    expect(db.nameCheck.findUnique).not.toHaveBeenCalled();
    expect(db.order.create.mock.calls[0][0].data).toMatchObject({
      firstName: "Mama Ola Kitchen",
      backupName: null,
      businessType: null,
      nameCheckId: null,
      scumlCategoryId: null,
      items: [{ key: "LOGO", label: "Logo", priceKobo: 3_000_000 }],
      totalKobo: 3_000_000,
      termsVersion: LOGO_TERMS.version,
      payments: { create: { amountKobo: 3_000_000 } },
      logoDesign: { create: { config: testLogo() } },
    });
    expect(initializeTransaction).toHaveBeenCalledWith(
      expect.objectContaining({ amountKobo: 3_000_000 }),
    );
  });

  it("refuses a registration, a wrong total and a logo that's gone", async () => {
    await expect(
      placeOrder(
        {
          ...logoOnly,
          services: ["CAC_BUSINESS_NAME"],
          shownTotalKobo: 3_500_000,
        },
        context,
      ),
    ).rejects.toThrow("isn’t available");
    await expect(
      placeOrder({ ...logoOnly, shownTotalKobo: 1 }, context),
    ).rejects.toThrow("prices just changed");
    db.logoDesign.findUnique.mockResolvedValue(null);
    await expect(placeOrder(logoOnly, context)).rejects.toThrow(
      "find your logo",
    );
    expect(db.order.create).not.toHaveBeenCalled();
  });

  it("allows business cards on their own", async () => {
    await placeOrder(
      {
        ...logoOnly,
        services: ["BUSINESS_CARD"],
        logoDesignId: null,
        shownTotalKobo: 2_000_000,
      },
      context,
    );
    const { data } = db.order.create.mock.calls[0][0];
    expect(data.items.map((item: { key: string }) => item.key)).toEqual([
      "BUSINESS_CARD",
    ]);
    expect(data).not.toHaveProperty("logoDesign");
  });
});
