import { beforeEach, expect, it, vi } from "vitest";

const { db } = vi.hoisted(() => ({
  db: {
    order: { findMany: vi.fn() },
    businessCardDesign: { findMany: vi.fn() },
  },
}));
vi.mock("server-only", () => ({}));
vi.mock("@/server/db", () => ({ db }));

import { listMyOrders, openOrders } from "./my-orders";

beforeEach(() => {
  vi.resetAllMocks();
  db.businessCardDesign.findMany.mockResolvedValue([]);
});

it("finds orders by verified email only, and none without one", async () => {
  await expect(listMyOrders([])).resolves.toEqual([]);
  expect(db.order.findMany).not.toHaveBeenCalled();

  db.order.findMany.mockResolvedValue([]);
  await listMyOrders(["ada@example.com"]);
  const { where } = db.order.findMany.mock.calls[0][0];
  expect(where.customerEmail).toEqual({ in: ["ada@example.com"] });
  // Unpaid orders have no tracker to open, and erased ones are nobody's.
  expect(where.status.in).not.toContain("PENDING_PAYMENT");
  expect(where.status.in).not.toContain("CANCELLED");
});

it("offers files only once they're paid for and made", async () => {
  for (const key of ["ACCOUNT_ID", "ACCESS_KEY_ID", "SECRET_ACCESS_KEY"]) {
    vi.stubEnv(`R2_${key}`, "x");
  }
  vi.stubEnv("R2_BUCKET", "private");
  const order = (id: string, status: string, design: string) => ({
    id,
    status,
    items: [{ key: "LOGO", label: "Logo", priceKobo: 1 }],
    logoDesign: { status: design },
  });
  db.order.findMany.mockResolvedValue([
    order("done", "COMPLETED", "DELIVERED"),
    order("making", "PAID", "PAID"),
    order("refunded", "REFUNDED", "DELIVERED"),
  ]);
  const orders = await listMyOrders(["ada@example.com"]);
  expect(orders.map(({ id, logoReady }) => [id, logoReady])).toEqual([
    ["done", true],
    ["making", false],
    ["refunded", false],
  ]);
  expect(openOrders(orders).map(({ id }) => id)).toEqual(["making"]);
  vi.unstubAllEnvs();
});
