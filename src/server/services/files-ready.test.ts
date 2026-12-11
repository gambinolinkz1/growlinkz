import { beforeEach, describe, expect, it, vi } from "vitest";

const { db, send } = vi.hoisted(() => ({
  db: {
    $queryRaw: vi.fn(),
    order: { findUnique: vi.fn(), updateMany: vi.fn() },
    logoDesign: { findUnique: vi.fn() },
    businessCardDesign: { findUnique: vi.fn() },
    orderUpdate: { create: vi.fn(), findFirst: vi.fn() },
  },
  send: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/server/db", () => ({ db }));
vi.mock("@/inngest/client", () => ({ inngest: { send } }));

import { announceFilesReady, recordFilesReady } from "./files-ready";

const item = (key: string) => ({ key, label: key, priceKobo: 1 });
const MESSAGE = "Your files are ready.";

/** What the order is told, given its items and how far each design is. */
async function record(
  keys: string[],
  designs: { logo?: string; card?: string },
  { wasPaid = true } = {},
) {
  db.order.findUnique.mockResolvedValue({ items: keys.map(item) });
  const found = (status?: string) => (status ? { status } : null);
  db.logoDesign.findUnique.mockResolvedValue(found(designs.logo));
  db.businessCardDesign.findUnique.mockResolvedValue(found(designs.card));
  db.order.updateMany.mockResolvedValue({ count: wasPaid ? 1 : 0 });
  await recordFilesReady(db as never, "o1", MESSAGE);
  return db.orderUpdate.create.mock.calls[0][0].data;
}

beforeEach(() => vi.resetAllMocks());

describe("recordFilesReady", () => {
  it.each([
    ["a logo alone", ["LOGO"], { logo: "DELIVERED" }],
    ["cards alone", ["BUSINESS_CARD"], { card: "DELIVERED" }],
    [
      "a logo and cards",
      ["LOGO", "BUSINESS_CARD"],
      { logo: "DELIVERED", card: "DELIVERED" },
    ],
  ])("completes an order of %s", async (_name, keys, designs) => {
    await expect(record(keys, designs)).resolves.toMatchObject({
      kind: "STATUS",
      status: "COMPLETED",
      public: true,
    });
    expect(db.order.updateMany).toHaveBeenCalledWith({
      where: { id: "o1", status: "PAID" },
      data: { status: "COMPLETED" },
    });
    // Locked first, so the logo and card jobs can't miss each other.
    expect(db.$queryRaw.mock.invocationCallOrder[0]).toBeLessThan(
      db.order.findUnique.mock.invocationCallOrder[0],
    );
  });

  it.each([
    [
      "the card is still being made",
      ["LOGO", "BUSINESS_CARD"],
      { logo: "DELIVERED", card: "PAID" },
    ],
    [
      "the logo isn't designed yet",
      ["LOGO", "BUSINESS_CARD"],
      { card: "DELIVERED" },
    ],
    ["there is a registration", ["CAC_LTD", "LOGO"], { logo: "DELIVERED" }],
    [
      "it's the starter bundle",
      ["STARTER"],
      { logo: "DELIVERED", card: "DELIVERED" },
    ],
  ])("only adds a note when %s", async (_name, keys, designs) => {
    await expect(record(keys, designs)).resolves.toMatchObject({
      kind: "NOTE",
      message: MESSAGE,
    });
    expect(db.order.updateMany).not.toHaveBeenCalled();
  });

  it("only adds a note when a completed order's files are replaced", async () => {
    await expect(
      record(["LOGO"], { logo: "DELIVERED" }, { wasPaid: false }),
    ).resolves.toMatchObject({ kind: "NOTE", message: MESSAGE });
  });
});

it("announceFilesReady queues the email for an unsent completion only", async () => {
  db.orderUpdate.findFirst.mockResolvedValueOnce({ id: "upd_1" });
  await announceFilesReady("o1");
  await announceFilesReady("o1");
  expect(send).toHaveBeenCalledOnce();
  expect(send.mock.calls[0][0]).toMatchObject({
    id: "order-status-upd_1",
    data: { orderId: "o1", updateId: "upd_1" },
  });
  expect(db.orderUpdate.findFirst.mock.calls[0][0].where).toMatchObject({
    status: "COMPLETED",
    authorUserId: null,
    emailedAt: null,
  });
});
