import { beforeEach, describe, expect, it, vi } from "vitest";

const { db, send, initializeTransaction } = vi.hoisted(() => ({
  db: {
    rateLimitEvent: { count: vi.fn(), create: vi.fn() },
    servicePrice: { findMany: vi.fn() },
    order: { findUnique: vi.fn(), create: vi.fn() },
    payment: { create: vi.fn(), updateMany: vi.fn() },
    logoDesign: { findUnique: vi.fn() },
    businessCardDesign: {
      create: vi.fn(),
      findUnique: vi.fn(),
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

import { CARD_TERMS, joinVersions, LOGO_TERMS } from "@/config/order-terms";
import { nameOnlyLogo } from "@/lib/cards/config";
import { testCard } from "@/lib/cards/test-config";
import { testLogo } from "@/lib/logo/test-config";
import { NotFoundError } from "@/server/errors";

import { addCardToOrder } from "./card-add-on";
import { placeCardOrder } from "./card-orders";

const context = { ip: "10.0.0.1", origin: "https://growlinkz.test" };
const PAY_URL = "https://checkout.paystack.com/x";
const LOGO = { key: "LOGO", label: "Logo", priceKobo: 3_000_000 };
const CARD = { key: "BUSINESS_CARD", label: "Cards", priceKobo: 2_000_000 };
const CAC = { key: "CAC_LTD", label: "CAC", priceKobo: 1 };

const card = testCard();
const nameCard = testCard({
  mode: "name",
  logo: nameOnlyLogo("Crestgate", card),
});

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("PAYSTACK_SECRET_KEY", "sk_test_unit");
  vi.stubEnv("IP_HASH_SECRET", "test-secret");
  db.rateLimitEvent.count.mockResolvedValue(0);
  db.servicePrice.findMany.mockResolvedValue(
    [LOGO, CARD].map((offer) => ({ ...offer, description: "" })),
  );
  db.order.create.mockResolvedValue({ number: 8 });
  db.businessCardDesign.create.mockResolvedValue({ id: "card_1", version: 1 });
  db.businessCardDesign.updateMany.mockResolvedValue({ count: 1 });
  initializeTransaction.mockResolvedValue(PAY_URL);
  return () => vi.unstubAllEnvs();
});

describe("placeCardOrder", () => {
  const input = {
    cardId: "6f6f0d8c-3f0b-4d56-9a3e-0c1f5a2b7c11",
    name: "Ada Okafor",
    email: "ada@example.com",
    phone: "+2348031234567",
    acceptedTerms: [LOGO_TERMS.version, CARD_TERMS.version],
    shownTotalKobo: 2_000_000,
  };
  const draft = (config: object, status = "DRAFT") =>
    db.businessCardDesign.findUnique.mockResolvedValue({
      id: input.cardId,
      config,
      status,
    });

  it("sells a name-only card on its own, with nothing to register", async () => {
    draft(nameCard);
    await expect(placeCardOrder(input, context)).resolves.toBe(PAY_URL);
    const { data } = db.order.create.mock.calls[0][0];
    expect(data).toMatchObject({
      firstName: "Crestgate",
      termsVersion: CARD_TERMS.version,
      items: [CARD],
      totalKobo: 2_000_000,
      cardDesign: { create: { config: nameCard } },
    });
    expect(data).not.toHaveProperty("logoDesign");
    expect(data).not.toHaveProperty("businessType");
    expect(send).not.toHaveBeenCalled();
  });

  it("adds the logo when the card uses one", async () => {
    draft(card);
    await placeCardOrder({ ...input, shownTotalKobo: 5_000_000 }, context);
    expect(db.order.create.mock.calls[0][0].data).toMatchObject({
      items: [LOGO, CARD],
      termsVersion: joinVersions(LOGO_TERMS.version, CARD_TERMS.version),
      totalKobo: 5_000_000,
      logoDesign: { create: { config: card.logo } },
    });
  });

  it("refuses a changed price, a used draft and payments switched off", async () => {
    draft(card);
    await expect(placeCardOrder(input, context)).rejects.toThrow(
      "prices just changed",
    );
    draft(nameCard, "DELIVERED");
    await expect(placeCardOrder(input, context)).rejects.toThrow(
      "couldn’t find your card",
    );
    draft(nameCard);
    vi.stubEnv("PAYSTACK_SECRET_KEY", "");
    await expect(placeCardOrder(input, context)).rejects.toThrow("WhatsApp");
    expect(db.order.create).not.toHaveBeenCalled();
  });
});

describe("addCardToOrder", () => {
  const input = {
    token: "f".repeat(64),
    config: card,
    shownTotalKobo: 2_000_000 as number | null,
    acceptedTerms: [LOGO_TERMS.version, CARD_TERMS.version],
  };
  const ownLogo = testLogo({ icon: "car" });
  const order = {
    id: "o1",
    number: 7,
    status: "DOCUMENTS_NEEDED",
    items: [CAC, LOGO],
    customerEmail: "ada@example.com",
    firstName: "Crestgate Homes",
    backupName: "Keystone Homes",
    firstNameDecision: null,
    backupNameDecision: null,
    logoDesign: { config: ownLogo } as object | null,
  };
  beforeEach(() => {
    db.order.findUnique.mockResolvedValue(order);
    db.businessCardDesign.findUnique.mockResolvedValue(null);
  });

  it("sells only the card when the logo is paid, using the order's logo", async () => {
    await expect(addCardToOrder(input, context)).resolves.toEqual({
      status: "pay",
      url: PAY_URL,
    });
    const saved = db.businessCardDesign.create.mock.calls[0][0].data;
    expect(saved).toMatchObject({ status: "DRAFT", config: { logo: ownLogo } });
    expect(db.payment.create.mock.calls[0][0].data).toMatchObject({
      amountKobo: 2_000_000,
      addOn: { items: [CARD], termsVersion: CARD_TERMS.version },
    });
    expect(send).not.toHaveBeenCalled();
  });

  it("sells the logo too when it isn't paid for", async () => {
    db.order.findUnique.mockResolvedValue({ ...order, items: [CAC] });
    await expect(addCardToOrder(input, context)).rejects.toThrow(
      "price just changed",
    );
    await addCardToOrder({ ...input, shownTotalKobo: 5_000_000 }, context);
    expect(db.payment.create.mock.calls[0][0].data).toMatchObject({
      amountKobo: 5_000_000,
      addOn: {
        items: [LOGO, CARD],
        termsVersion: joinVersions(LOGO_TERMS.version, CARD_TERMS.version),
      },
    });
  });

  it("is free when the order already includes cards", async () => {
    db.order.findUnique.mockResolvedValue({
      ...order,
      items: [CAC, LOGO, CARD],
    });
    await expect(
      addCardToOrder(
        { ...input, shownTotalKobo: null, acceptedTerms: [] },
        context,
      ),
    ).resolves.toEqual({ status: "added" });
    expect(db.payment.create).not.toHaveBeenCalled();
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({ name: "card/files-requested" }),
    );
  });

  it("needs the terms, and a logo before a card with a logo", async () => {
    await expect(
      addCardToOrder({ ...input, acceptedTerms: [] }, context),
    ).rejects.toThrow("accept the terms");
    db.order.findUnique.mockResolvedValue({ ...order, logoDesign: null });
    await expect(addCardToOrder(input, context)).rejects.toThrow(
      "Design your logo first",
    );
    expect(db.businessCardDesign.create).not.toHaveBeenCalled();
  });

  it.each(["PENDING_PAYMENT", "REFUNDED", "CANCELLED"])(
    "is not found on a %s order",
    async (status) => {
      db.order.findUnique.mockResolvedValue({ ...order, status });
      await expect(addCardToOrder(input, context)).rejects.toThrow(
        NotFoundError,
      );
    },
  );

  it.each(["PAID", "DELIVERED"])(
    "can't change a card that is %s",
    async (status) => {
      db.businessCardDesign.findUnique.mockResolvedValue({
        id: "card_1",
        config: card,
        status,
      });
      await expect(addCardToOrder(input, context)).rejects.toThrow(
        "already being made",
      );
    },
  );
});
