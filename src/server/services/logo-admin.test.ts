import { beforeEach, describe, expect, it, vi } from "vitest";

const { db, send } = vi.hoisted(() => ({
  db: {
    $transaction: vi.fn(),
    order: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
      findUniqueOrThrow: vi.fn(),
    },
    logoDesign: { upsert: vi.fn() },
    auditLog: { create: vi.fn() },
  },
  send: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/server/db", () => ({ db }));
vi.mock("@/inngest/client", () => ({ inngest: { send } }));

import { testLogo } from "@/lib/logo/test-config";
import type { AgencyRole } from "@/server/access-policy";
import { NotFoundError } from "@/server/errors";

import { getOrderLogo, listLogoOrders, replaceOrderLogo } from "./logo-admin";

const viewer = (agencyRole: AgencyRole | null) => ({ id: "u1", agencyRole });
const ALLOWED = ["OWNER", "DESIGNER"] as const;
const REFUSED = ["LAWYER", "MANAGER", "CREATOR", null] as const;

const paidOrder = {
  id: "o1",
  number: 7,
  status: "PAID",
  items: [{ key: "LOGO", label: "Logo", priceKobo: 1 }],
  description: "We rent apartments",
  firstName: "Crestgate Homes Ltd",
  backupName: "Keystone Homes Ltd",
  firstNameDecision: null,
  backupNameDecision: null,
  createdAt: new Date(),
  logoDesign: null,
};
const input = { orderId: "o1", config: testLogo() };

beforeEach(() => {
  vi.resetAllMocks();
  db.$transaction.mockImplementation((run) => run(db));
  db.order.findUnique.mockResolvedValue(paidOrder);
  db.order.findMany.mockResolvedValue([paidOrder]);
  db.order.findUniqueOrThrow.mockResolvedValue({ customerEmail: "a@b.co" });
  db.logoDesign.upsert.mockResolvedValue({ id: "design_1", version: 2 });
});

describe("who can work on an order's logo", () => {
  it.each(ALLOWED)(
    "%s opens the editor and replaces the files",
    async (role) => {
      await expect(getOrderLogo(viewer(role), "o1")).resolves.toMatchObject({
        name: "Crestgate Homes",
      });
      await replaceOrderLogo(viewer(role), input);
      expect(db.auditLog.create).toHaveBeenCalledOnce();
      expect(send).toHaveBeenCalledWith(
        expect.objectContaining({ id: "logo-files-design_1-2" }),
      );
    },
  );

  it.each(REFUSED)("%s can't see or change it", async (role) => {
    await expect(getOrderLogo(viewer(role), "o1")).rejects.toThrow(
      NotFoundError,
    );
    await expect(replaceOrderLogo(viewer(role), input)).rejects.toThrow(
      NotFoundError,
    );
    await expect(listLogoOrders(viewer(role))).resolves.toEqual([]);
    expect(db.logoDesign.upsert).not.toHaveBeenCalled();
    expect(db.order.findMany).not.toHaveBeenCalled();
  });

  it("not before the order is paid, whatever the role", async () => {
    for (const status of ["PENDING_PAYMENT", "REFUNDED"]) {
      db.order.findUnique.mockResolvedValue({ ...paidOrder, status });
      for (const role of ALLOWED)
        await expect(replaceOrderLogo(viewer(role), input)).rejects.toThrow(
          NotFoundError,
        );
    }
  });

  it("never loads contact details, payments or documents", async () => {
    await getOrderLogo(viewer("DESIGNER"), "o1");
    await listLogoOrders(viewer("DESIGNER"));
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
