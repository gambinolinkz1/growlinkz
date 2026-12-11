import { beforeEach, expect, it, vi } from "vitest";

const { db, addBreadcrumb } = vi.hoisted(() => ({
  db: {
    $transaction: vi.fn(),
    order: { updateManyAndReturn: vi.fn() },
    orderUpdate: { createMany: vi.fn() },
    businessCardDesign: { deleteMany: vi.fn() },
    logoDesign: { updateMany: vi.fn() },
    nameCheck: { updateMany: vi.fn() },
  },
  addBreadcrumb: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/server/db", () => ({ db }));
vi.mock("@sentry/nextjs", () => ({ addBreadcrumb }));

import { eraseUnpaidOrders } from "./unpaid-orders";

const NOW = new Date("2026-12-31T02:00:00Z");

beforeEach(() => {
  vi.resetAllMocks();
  db.$transaction.mockImplementation((run) => run(db));
  db.order.updateManyAndReturn.mockResolvedValue([{ id: "o1" }, { id: "o2" }]);
  db.businessCardDesign.deleteMany.mockResolvedValue({ count: 1 });
  db.nameCheck.updateMany.mockResolvedValue({ count: 2 });
});

it("cancels and erases only orders no money arrived for, after 30 days", async () => {
  await eraseUnpaidOrders(NOW);
  expect(db.order.updateManyAndReturn).toHaveBeenCalledExactlyOnceWith({
    where: {
      status: "PENDING_PAYMENT",
      payments: { none: { status: { in: ["PAID", "MISMATCH"] } } },
      createdAt: { lt: new Date("2026-12-01T02:00:00Z") },
    },
    // Nothing else: items, totals, dates and names stay for reporting.
    data: {
      status: "CANCELLED",
      customerName: "deleted",
      customerEmail: "deleted",
      customerPhone: "deleted",
      description: "",
    },
    select: { id: true },
  });
});

it("clears the designs, and tells the team but not the customer", async () => {
  await eraseUnpaidOrders(NOW);
  const where = { orderId: { in: ["o1", "o2"] } };
  expect(db.businessCardDesign.deleteMany).toHaveBeenCalledWith({ where });
  expect(db.logoDesign.updateMany).toHaveBeenCalledWith({
    where,
    data: { customerEmail: null },
  });
  const { data } = db.orderUpdate.createMany.mock.calls[0][0];
  expect(data).toHaveLength(2);
  expect(data[0]).toMatchObject({ status: "CANCELLED", public: false });
});

it("clears a name check only when every order made from it is erased", async () => {
  await eraseUnpaidOrders(NOW);
  expect(db.nameCheck.updateMany).toHaveBeenCalledWith({
    where: {
      description: { not: "" },
      orders: { some: {}, every: { customerEmail: "deleted" } },
    },
    data: { description: "" },
  });
});

it("leaves counts, and nothing personal, for Sentry", async () => {
  const counts = { orders: 2, cards: 1, nameChecks: 2 };
  await expect(eraseUnpaidOrders(NOW)).resolves.toEqual(counts);
  expect(addBreadcrumb).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ category: "retention", data: counts }),
  );
});
