import { beforeEach, describe, expect, it, vi } from "vitest";

const { db, send } = vi.hoisted(() => {
  const db = {
    order: { findUnique: vi.fn(), updateMany: vi.fn(), update: vi.fn() },
    orderUpdate: { create: vi.fn() },
    user: { findFirst: vi.fn() },
    nameCheck: { update: vi.fn() },
    scumlCategory: { findFirst: vi.fn() },
    auditLog: { create: vi.fn() },
    $transaction: vi.fn(),
  };
  return { db, send: vi.fn() };
});
vi.mock("server-only", () => ({}));
vi.mock("@/server/db", () => ({ db }));
vi.mock("@/inngest/client", () => ({ inngest: { send } }));

import {
  addOrderUpdate,
  assignLawyer,
  changeOrderStatus,
  ORDER_STATUS_CHANGED_EVENT,
  recordNameDecision,
} from "./order-admin-actions";

const owner = { id: "owner_1", agencyRole: "OWNER" as const };
const lawyer = { id: "law_1", agencyRole: "LAWYER" as const };
const otherLawyer = { id: "law_2", agencyRole: "LAWYER" as const };
const orderId = "8b0c6a64-0a51-4f39-9c55-3f9f1f0f1d11";

const order = (overrides = {}) => ({
  id: orderId,
  status: "LAWYER_REVIEWING",
  assignedLawyerId: "law_1",
  nameCheckId: "check_1",
  firstName: "Crestgate Homes",
  backupName: "Keystone Homes",
  firstNameDecision: null,
  backupNameDecision: null,
  items: [{ key: "CAC_BUSINESS_NAME", label: "CAC", priceKobo: 1 }],
  ...overrides,
});

beforeEach(() => {
  vi.resetAllMocks();
  db.$transaction.mockImplementation(async (arg: unknown) =>
    typeof arg === "function" ? arg(db) : Promise.all(arg as unknown[]),
  );
  db.order.findUnique.mockResolvedValue(order());
  db.order.updateMany.mockResolvedValue({ count: 1 });
  db.orderUpdate.create.mockResolvedValue({ id: "upd_1" });
});

describe("changeOrderStatus", () => {
  it("saves a public status update and emits order/status-changed", async () => {
    await changeOrderStatus(lawyer, {
      orderId,
      status: "NAME_FILED",
      message: "Filed this morning.",
    });
    expect(db.order.updateMany).toHaveBeenCalledWith({
      where: { id: orderId, status: "LAWYER_REVIEWING" },
      data: { status: "NAME_FILED" },
    });
    expect(db.orderUpdate.create.mock.calls[0][0].data).toMatchObject({
      kind: "STATUS",
      status: "NAME_FILED",
      message: "Filed this morning.",
      public: true,
      authorUserId: "law_1",
    });
    expect(send).toHaveBeenCalledWith({
      id: "order-status-upd_1",
      name: ORDER_STATUS_CHANGED_EVENT,
      data: { orderId, updateId: "upd_1" },
    });
  });

  it("hides an unassigned order from a lawyer: not found, nothing written", async () => {
    await expect(
      changeOrderStatus(otherLawyer, { orderId, status: "NAME_FILED" }),
    ).rejects.toMatchObject({ name: "NotFoundError" });
    expect(db.order.updateMany).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
  });

  it("lets only the OWNER refund", async () => {
    await expect(
      changeOrderStatus(lawyer, { orderId, status: "REFUNDED" }),
    ).rejects.toMatchObject({ name: "ForbiddenError" });
    await changeOrderStatus(owner, { orderId, status: "REFUNDED" });
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("never reopens an order whose customer was erased", async () => {
    db.order.findUnique.mockResolvedValue(
      order({ status: "CANCELLED", customerEmail: "deleted" }),
    );
    await expect(
      changeOrderStatus(owner, { orderId, status: "PAID" }),
    ).rejects.toThrow("details are erased");
    expect(db.order.updateMany).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
  });

  it("refuses unpaid orders and changes that lost a race", async () => {
    db.order.findUnique.mockResolvedValueOnce(
      order({ status: "PENDING_PAYMENT" }),
    );
    await expect(
      changeOrderStatus(owner, { orderId, status: "PAID" }),
    ).rejects.toThrow("isn’t paid");
    db.order.updateMany.mockResolvedValueOnce({ count: 0 });
    await expect(
      changeOrderStatus(owner, { orderId, status: "NAME_FILED" }),
    ).rejects.toThrow("Someone just changed");
    expect(send).not.toHaveBeenCalled();
  });
});

describe("recordNameDecision", () => {
  it("switches to the backup name when CAC rejects the first", async () => {
    db.order.findUnique.mockResolvedValue(order({ status: "NAME_FILED" }));
    await recordNameDecision(lawyer, { orderId, decision: "REJECTED" });
    expect(db.order.updateMany).toHaveBeenCalledWith({
      where: { id: orderId, status: "NAME_FILED" },
      data: { status: "NAME_REJECTED", firstNameDecision: "REJECTED" },
    });
    expect(db.orderUpdate.create.mock.calls[0][0].data).toMatchObject({
      kind: "NAME_DECISION",
      status: "NAME_REJECTED",
      public: true,
      message:
        "CAC didn’t accept Crestgate Homes. We’re moving to your backup name, Keystone Homes.",
    });
    expect(send).toHaveBeenCalledOnce();
  });

  it("records the decision on the backup once the first was rejected", async () => {
    db.order.findUnique.mockResolvedValue(
      order({ status: "NAME_FILED", firstNameDecision: "REJECTED" }),
    );
    await recordNameDecision(lawyer, { orderId, decision: "APPROVED" });
    expect(db.order.updateMany.mock.calls[0][0].data).toEqual({
      status: "NAME_APPROVED",
      backupNameDecision: "APPROVED",
    });
    expect(db.orderUpdate.create.mock.calls[0][0].data.message).toBe(
      "CAC approved Keystone Homes.",
    );
  });

  it("asks for a new name after both are rejected", async () => {
    db.order.findUnique.mockResolvedValue(
      order({ status: "NAME_FILED", firstNameDecision: "REJECTED" }),
    );
    await recordNameDecision(lawyer, { orderId, decision: "REJECTED" });
    expect(db.order.updateMany.mock.calls[0][0].data).toEqual({
      status: "NAME_REJECTED",
      backupNameDecision: "REJECTED",
    });
    expect(db.orderUpdate.create.mock.calls[0][0].data.message).toMatch(
      /choose a new name/,
    );
  });

  it("only works while a name is filed with CAC", async () => {
    await expect(
      recordNameDecision(lawyer, { orderId, decision: "APPROVED" }),
    ).rejects.toThrow("filed with CAC first");
    expect(db.order.updateMany).not.toHaveBeenCalled();
  });
});

describe("assignLawyer", () => {
  it("is OWNER only, and only to someone with the lawyer role", async () => {
    await expect(
      assignLawyer(lawyer, { orderId, lawyerId: "law_1" }),
    ).rejects.toMatchObject({ name: "ForbiddenError" });
    db.user.findFirst.mockResolvedValueOnce(null);
    await expect(
      assignLawyer(owner, { orderId, lawyerId: "manager_1" }),
    ).rejects.toThrow("lawyer role");
    expect(db.user.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "manager_1", agencyRole: "LAWYER" },
      }),
    );
    db.user.findFirst.mockResolvedValueOnce({ id: "law_2", name: "Barr. Ade" });
    await assignLawyer(owner, { orderId, lawyerId: "law_2" });
    expect(db.order.update).toHaveBeenCalledWith({
      where: { id: orderId },
      data: { assignedLawyerId: "law_2" },
    });
    expect(db.orderUpdate.create.mock.calls[0][0].data.public).toBeFalsy();
  });
});

describe("addOrderUpdate", () => {
  it("saves internal notes and public updates without emailing", async () => {
    await addOrderUpdate(lawyer, {
      orderId,
      message: "Called the customer.",
      public: false,
    });
    await addOrderUpdate(lawyer, {
      orderId,
      message: "Waiting on CAC.",
      public: true,
    });
    expect(
      db.orderUpdate.create.mock.calls.map(([arg]) => arg.data.public),
    ).toEqual([false, true]);
    expect(send).not.toHaveBeenCalled();
  });
});

describe("a branding-only order", () => {
  beforeEach(() =>
    db.order.findUnique.mockResolvedValue(
      order({
        status: "PAID",
        assignedLawyerId: null,
        nameCheckId: null,
        backupName: null,
        items: [{ key: "LOGO", label: "Logo", priceKobo: 1 }],
      }),
    ),
  );

  it("can't be moved to a CAC step or given to a lawyer", async () => {
    for (const status of ["DOCUMENTS_NEEDED", "CERTIFICATE_READY"] as const) {
      await expect(
        changeOrderStatus(owner, { orderId, status }),
      ).rejects.toThrow("with a registration");
    }
    await expect(
      assignLawyer(owner, { orderId, lawyerId: "law_1" }),
    ).rejects.toThrow("nothing for a lawyer");
    expect(db.order.updateMany).not.toHaveBeenCalled();
    expect(db.order.update).not.toHaveBeenCalled();
  });

  it("can be completed or refunded", async () => {
    await changeOrderStatus(owner, { orderId, status: "COMPLETED" });
    await changeOrderStatus(owner, { orderId, status: "REFUNDED" });
    expect(send).toHaveBeenCalledTimes(2);
  });
});
