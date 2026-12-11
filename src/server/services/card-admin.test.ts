import { beforeEach, describe, expect, it, vi } from "vitest";

const { db, send } = vi.hoisted(() => ({
  db: {
    $transaction: vi.fn(),
    order: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
      findUniqueOrThrow: vi.fn(),
    },
    businessCardDesign: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
      upsert: vi.fn(),
    },
    auditLog: { create: vi.fn() },
  },
  send: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/server/db", () => ({ db }));
vi.mock("@sentry/nextjs", () => ({ captureMessage: vi.fn() }));
vi.mock("@/inngest/client", () => ({ inngest: { send } }));

import { Prisma } from "@/generated/prisma/client";
import { testCard } from "@/lib/cards/test-config";
import { testLogo } from "@/lib/logo/test-config";
import type { AgencyRole } from "@/server/access-policy";
import { NotFoundError } from "@/server/errors";

import { getOrderCard, listDesignOrders, replaceOrderCard } from "./card-admin";

const viewer = (agencyRole: AgencyRole | null) => ({ id: "u1", agencyRole });
const ALLOWED = ["OWNER", "DESIGNER"] as const;
const REFUSED = ["LAWYER", "MANAGER", "CREATOR", null] as const;
const item = (key: string) => ({ key, label: key, priceKobo: 1 });

const paidOrder = {
  id: "o1",
  number: 7,
  status: "PAID",
  items: [item("STARTER")],
  firstName: "Crestgate Homes Ltd",
  backupName: "Keystone Homes Ltd",
  firstNameDecision: null,
  backupNameDecision: null,
  createdAt: new Date(),
  logoDesign: { config: testLogo({ icon: "car" }), status: "DELIVERED" },
};
const input = { orderId: "o1", config: testCard() };

beforeEach(() => {
  vi.resetAllMocks();
  db.$transaction.mockImplementation((run) => run(db));
  db.order.findUnique.mockResolvedValue(paidOrder);
  db.order.findMany.mockResolvedValue([paidOrder]);
  db.order.findUniqueOrThrow.mockResolvedValue({ customerEmail: "a@b.co" });
  db.businessCardDesign.findUnique.mockResolvedValue(null);
  db.businessCardDesign.findMany.mockResolvedValue([]);
  db.businessCardDesign.upsert.mockResolvedValue({ id: "card_1", version: 2 });
});

describe("who can work on an order's card", () => {
  it.each(ALLOWED)("%s edits it and makes the files again", async (role) => {
    await expect(getOrderCard(viewer(role), "o1")).resolves.toMatchObject({
      start: { details: { name: "" }, mode: "logo" },
    });
    await expect(listDesignOrders(viewer(role))).resolves.toHaveLength(1);
    await replaceOrderCard(viewer(role), input);
    // The order's own logo, whatever the browser sent.
    const { update } = db.businessCardDesign.upsert.mock.calls[0][0];
    expect(update.config.logo.icon).toBe("car");
    expect(update.version).toEqual({ increment: 1 });
    expect(db.auditLog.create).toHaveBeenCalledOnce();
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({ id: "card-files-card_1-2" }),
    );
  });

  it.each(REFUSED)("%s can't see or change it", async (role) => {
    await expect(getOrderCard(viewer(role), "o1")).rejects.toThrow(
      NotFoundError,
    );
    await expect(replaceOrderCard(viewer(role), input)).rejects.toThrow(
      NotFoundError,
    );
    await expect(listDesignOrders(viewer(role))).resolves.toEqual([]);
    expect(db.businessCardDesign.upsert).not.toHaveBeenCalled();
    expect(db.order.findMany).not.toHaveBeenCalled();
  });

  it("not before the order is paid, whatever the role", async () => {
    for (const changes of [
      { status: "PENDING_PAYMENT" },
      { status: "REFUNDED" },
      { items: [item("LOGO")] },
    ]) {
      db.order.findUnique.mockResolvedValue({ ...paidOrder, ...changes });
      for (const role of ALLOWED)
        await expect(replaceOrderCard(viewer(role), input)).rejects.toThrow(
          NotFoundError,
        );
    }
  });

  it("can't put an unpaid logo on the card", async () => {
    db.order.findUnique.mockResolvedValue({
      ...paidOrder,
      items: [item("BUSINESS_CARD")],
    });
    await expect(replaceOrderCard(viewer("OWNER"), input)).rejects.toThrow(
      "no paid logo",
    );
  });

  it("never loads contact details, payments or documents", async () => {
    await getOrderCard(viewer("DESIGNER"), "o1");
    await listDesignOrders(viewer("DESIGNER"));
    for (const call of [
      db.order.findUnique.mock.calls[0][0],
      db.order.findMany.mock.calls[0][0],
    ])
      for (const secret of [
        "customerName",
        "customerEmail",
        "customerPhone",
        "trackingToken",
        "payments",
        "documents",
        "updates",
      ])
        expect(call.select).not.toHaveProperty(secret);
  });
});

it("still opens on a site whose database has no card table yet", async () => {
  const missing = new Prisma.PrismaClientKnownRequestError("no table", {
    code: "P2021",
    clientVersion: "test",
  });
  db.businessCardDesign.findUnique.mockRejectedValue(missing);
  db.businessCardDesign.findMany.mockRejectedValue(missing);
  await expect(getOrderCard(viewer("OWNER"), "o1")).resolves.toMatchObject({
    card: null,
  });
  await expect(listDesignOrders(viewer("OWNER"))).resolves.toHaveLength(1);
});
