import { beforeEach, describe, expect, it, vi } from "vitest";

const { db, send } = vi.hoisted(() => ({
  db: {
    order: { findUnique: vi.fn() },
    servicePrice: { findMany: vi.fn() },
    businessCardDesign: { findFirst: vi.fn() },
    rateLimitEvent: { count: vi.fn(), create: vi.fn() },
  },
  send: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/server/db", () => ({ db }));
vi.mock("@/inngest/client", () => ({ inngest: { send } }));

import { testCard } from "@/lib/cards/test-config";

import {
  getTrackedOrder,
  requestTrackerLink,
  TRACKER_LINK_EVENT,
} from "./order-tracker";

const token = "f".repeat(64);

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("IP_HASH_SECRET", "test-secret");
  vi.stubEnv("PAYSTACK_SECRET_KEY", "");
  db.rateLimitEvent.count.mockResolvedValue(0);
  db.businessCardDesign.findFirst.mockResolvedValue(null);
  return () => vi.unstubAllEnvs();
});

describe("getTrackedOrder", () => {
  it("doesn't query for something that isn't a token (e.g. an order number)", async () => {
    for (const guess of [
      "12",
      "GL-0012",
      "8b0c6a64-0a51",
      "",
      "x".repeat(200),
    ]) {
      await expect(getTrackedOrder(guess)).resolves.toBeNull();
    }
    expect(db.order.findUnique).not.toHaveBeenCalled();
  });

  it("is null for an unknown token", async () => {
    db.order.findUnique.mockResolvedValue(null);
    await expect(getTrackedOrder(token)).resolves.toBeNull();
    expect(db.order.findUnique.mock.calls[0][0].where).toEqual({
      trackingToken: token,
    });
  });

  it("loads public updates only and no contact details", async () => {
    db.order.findUnique.mockResolvedValue({
      trackingToken: token,
      number: 12,
      status: "DOCUMENTS_NEEDED",
      firstName: "Crestgate Homes",
      backupName: "Keystone Homes",
      firstNameDecision: null,
      backupNameDecision: null,
      businessType: "BUSINESS_NAME",
      items: [
        { key: "CAC_BUSINESS_NAME", label: "CAC business name", priceKobo: 1 },
      ],
      assignedLawyer: { name: "Barr. Ade" },
      payments: [{ paidAt: new Date("2026-12-04T09:00:00Z") }],
      updates: [
        {
          id: "u1",
          status: "DOCUMENTS_NEEDED",
          message: null,
          createdAt: new Date("2026-12-04T10:00:00Z"),
        },
      ],
      documents: [{ kind: "GOVERNMENT_ID" }],
    });
    // Paystack is off here, so there is no logo to offer.
    const order = await getTrackedOrder(token);
    expect(order?.logo).toBeNull();
    const { select } = db.order.findUnique.mock.calls[0][0];
    expect(select.updates.where).toEqual({ public: true });
    expect(select.documents.where).toEqual({ status: "UPLOADED" });
    for (const secret of [
      "customerEmail",
      "customerPhone",
      "description",
      "id",
    ]) {
      expect(select).not.toHaveProperty(secret);
    }
    expect(order).toMatchObject({
      lawyerName: "Barr. Ade",
      documents: [
        { kind: "GOVERNMENT_ID", uploaded: true },
        { kind: "PASSPORT_PHOTO", uploaded: false },
        { kind: "SIGNATURE", uploaded: false },
      ],
      uploadsEnabled: false,
    });
    expect(order?.timeline?.[1]).toMatchObject({
      title: "Documents needed",
      state: "current",
    });
  });
});

it("a logo-only order has two steps and asks for no documents", async () => {
  db.order.findUnique.mockResolvedValue({
    trackingToken: token,
    number: 12,
    status: "PAID",
    firstName: "Crestgate Homes",
    backupName: null,
    firstNameDecision: null,
    backupNameDecision: null,
    businessType: null,
    items: [{ key: "LOGO", label: "Logo", priceKobo: 1 }],
    assignedLawyer: null,
    payments: [{ paidAt: new Date("2026-12-04T09:00:00Z") }],
    updates: [],
    documents: [],
    logoDesign: null,
  });
  const order = await getTrackedOrder(token);
  expect(order).toMatchObject({ hasRegistration: false, documents: [] });
  expect(order?.timeline?.map((step) => step.title)).toEqual([
    "Paid",
    "Files ready",
  ]);
});

describe("the logo on the tracker", () => {
  const CAC = { key: "CAC_BUSINESS_NAME", label: "CAC", priceKobo: 1 };
  const LOGO = { key: "LOGO", label: "Logo", priceKobo: 1 };
  const track = async (order: object) => {
    db.order.findUnique.mockResolvedValue({
      trackingToken: token,
      number: 12,
      status: "PAID",
      firstName: "Crestgate Homes",
      backupName: "Keystone Homes",
      firstNameDecision: null,
      backupNameDecision: null,
      businessType: "BUSINESS_NAME",
      assignedLawyer: null,
      payments: [],
      updates: [],
      documents: [],
      logoDesign: null,
      ...order,
    });
    return (await getTrackedOrder(token))?.logo;
  };

  it("goes from choosing to preparing to ready", async () => {
    const items = [CAC, LOGO];
    expect(await track({ items })).toMatchObject({ state: "choose" });
    for (const status of ["DRAFT", "PAID"]) {
      expect(
        await track({ items, logoDesign: { config: {}, status } }),
      ).toMatchObject({ state: "making" });
    }
    expect(
      await track({ items, logoDesign: { config: {}, status: "DELIVERED" } }),
    ).toMatchObject({ state: "ready" });
  });

  it("offers a logo at today's price when the order has none", async () => {
    vi.stubEnv("PAYSTACK_SECRET_KEY", "sk_test_unit");
    db.servicePrice.findMany.mockResolvedValue([
      { key: "LOGO", label: "Logo", description: "", priceKobo: 3_000_000 },
    ]);
    expect(await track({ items: [CAC] })).toMatchObject({
      state: "offer",
      priceKobo: 3_000_000,
    });
  });

  it.each(["PENDING_PAYMENT", "REFUNDED", "CANCELLED"])(
    "shows nothing on a %s order, even with files made",
    async (status) => {
      expect(
        await track({
          status,
          items: [CAC, LOGO],
          logoDesign: { config: {}, status: "DELIVERED" },
        }),
      ).toBeNull();
    },
  );
});

describe("an order for cards alone", () => {
  const CARD = { key: "BUSINESS_CARD", label: "Card files", priceKobo: 1 };
  const track = (card: object | null, order = {}) => {
    db.order.findUnique.mockResolvedValue({
      trackingToken: token,
      number: 13,
      status: "PAID",
      firstName: "Crestgate",
      backupName: null,
      firstNameDecision: null,
      backupNameDecision: null,
      businessType: null,
      items: [CARD],
      assignedLawyer: null,
      payments: [{ paidAt: new Date("2026-12-11T09:00:00Z") }],
      updates: [],
      documents: [],
      logoDesign: null,
      ...order,
    });
    db.businessCardDesign.findFirst.mockResolvedValue(card);
    return getTrackedOrder(token);
  };

  it("has no CAC steps or documents, and ends when the files are ready", async () => {
    const making = await track({ config: testCard(), status: "PAID" });
    expect(making).toMatchObject({
      hasRegistration: false,
      documents: [],
      logo: null,
      cards: {
        state: "making",
        preview: { code: { modules: expect.any(Number) } },
      },
    });
    expect(making?.timeline?.map(({ title, state }) => [title, state])).toEqual(
      [
        ["Paid", "current"],
        ["Files ready", "next"],
      ],
    );
    const ready = await track(
      { config: testCard(), status: "DELIVERED" },
      { status: "COMPLETED" },
    );
    expect(ready?.cards?.state).toBe("ready");
    expect(ready?.timeline?.at(-1)).toMatchObject({
      title: "Files ready",
      state: "done",
    });
  });

  it("shows no card once refunded", async () => {
    const order = await track(
      { config: testCard(), status: "DELIVERED" },
      { status: "REFUNDED" },
    );
    expect(order).toMatchObject({ cards: null, timeline: null });
  });
});

describe("requestTrackerLink", () => {
  const now = new Date("2026-12-10T12:30:00Z");
  const context = { ip: "10.0.0.1", now };
  const paidOrder = {
    id: "order_1",
    customerEmail: "Ada@Example.com",
    status: "PAID",
  };

  it("emails the link when the number and email match a paid order", async () => {
    db.order.findUnique.mockResolvedValue(paidOrder);
    await requestTrackerLink({ number: 12, email: "ada@example.com" }, context);
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({
        name: TRACKER_LINK_EVENT,
        data: expect.objectContaining({ orderId: "order_1" }),
      }),
    );
  });

  it("does nothing, silently, for a wrong email, unpaid or missing order", async () => {
    db.order.findUnique.mockResolvedValueOnce(paidOrder);
    await requestTrackerLink({ number: 12, email: "eve@example.com" }, context);
    db.order.findUnique.mockResolvedValueOnce({
      ...paidOrder,
      status: "PENDING_PAYMENT",
    });
    await requestTrackerLink({ number: 12, email: "ada@example.com" }, context);
    db.order.findUnique.mockResolvedValueOnce(null);
    await requestTrackerLink({ number: 99, email: "ada@example.com" }, context);
    expect(send).not.toHaveBeenCalled();
  });

  it("is rate limited per IP", async () => {
    db.rateLimitEvent.count.mockResolvedValue(5);
    await expect(
      requestTrackerLink({ number: 12, email: "ada@example.com" }, context),
    ).rejects.toMatchObject({ name: "RateLimitedError" });
    expect(db.order.findUnique).not.toHaveBeenCalled();
  });
});
