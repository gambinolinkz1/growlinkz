import { beforeEach, describe, expect, it, vi } from "vitest";

const { db } = vi.hoisted(() => ({
  db: {
    order: { findMany: vi.fn(), findUnique: vi.fn() },
    businessCardDesign: { findUnique: vi.fn() },
  },
}));
vi.mock("server-only", () => ({}));
vi.mock("@/server/db", () => ({ db }));

import { getAdminOrder, listOrders } from "./order-admin";

const lawyer = { id: "law_1", agencyRole: "LAWYER" as const };

beforeEach(() => {
  vi.resetAllMocks();
  db.order.findMany.mockResolvedValue([]);
});

describe("listOrders", () => {
  it("limits a lawyer to orders assigned to them", async () => {
    await listOrders(lawyer, {});
    const { where, orderBy } = db.order.findMany.mock.calls[0][0];
    expect(where.AND[0]).toEqual({ assignedLawyerId: "law_1" });
    expect(orderBy).toEqual({ createdAt: "desc" });
  });

  it("returns nothing for roles without orders, without querying", async () => {
    await expect(
      listOrders({ id: "m", agencyRole: "MANAGER" }, {}),
    ).resolves.toEqual([]);
    expect(db.order.findMany).not.toHaveBeenCalled();
  });

  it("filters by status and service, and searches number, names and email", async () => {
    await listOrders(
      { id: "o", agencyRole: "OWNER" },
      { status: "NAME_FILED", service: "SCUML", q: "GL-0012" },
    );
    const [visible, status, service, search] =
      db.order.findMany.mock.calls[0][0].where.AND;
    expect(visible).toEqual({});
    expect(status).toEqual({ status: "NAME_FILED" });
    expect(service).toEqual({
      items: { array_contains: [{ key: "SCUML" }] },
    });
    expect(search.OR).toContainEqual({ number: 12 });
    expect(search.OR).toContainEqual({
      customerEmail: { contains: "GL-0012", mode: "insensitive" },
    });
  });

  it("separates registrations from branding-only orders", async () => {
    const owner = { id: "o", agencyRole: "OWNER" as const };
    await listOrders(owner, { type: "registration" });
    await listOrders(owner, { type: "branding" });
    const [registration, branding] = db.order.findMany.mock.calls.map(
      ([query]) => query.where.AND,
    );
    const hasRegistration = {
      OR: ["STARTER", "CAC_BUSINESS_NAME", "CAC_LTD"].map((key) => ({
        items: { array_contains: [{ key }] },
      })),
    };
    expect(registration).toContainEqual(hasRegistration);
    expect(branding).toContainEqual({ NOT: hasRegistration });
  });
});

describe("getAdminOrder", () => {
  it("is not found for a lawyer the order isn't assigned to", async () => {
    db.order.findUnique.mockResolvedValue({
      id: "o1",
      assignedLawyerId: "law_2",
      items: [],
      businessType: "BUSINESS_NAME",
      payments: [],
    });
    await expect(getAdminOrder(lawyer, "o1")).rejects.toMatchObject({
      name: "NotFoundError",
    });
  });

  it("opens an assigned order with document access", async () => {
    db.order.findUnique.mockResolvedValue({
      id: "o1",
      assignedLawyerId: "law_1",
      items: [{ key: "CAC_BUSINESS_NAME", label: "CAC", priceKobo: 1 }],
      businessType: "BUSINESS_NAME",
      payments: [],
    });
    await expect(getAdminOrder(lawyer, "o1")).resolves.toMatchObject({
      canViewDocuments: true,
      canAssignLawyer: false,
      requiredDocuments: ["GOVERNMENT_ID", "PASSPORT_PHOTO", "SIGNATURE"],
    });
  });

  it("asks for no documents on a logo-only order", async () => {
    db.order.findUnique.mockResolvedValue({
      id: "o1",
      assignedLawyerId: null,
      items: [{ key: "LOGO", label: "Logo", priceKobo: 1 }],
      businessType: null,
      payments: [],
    });
    await expect(
      getAdminOrder({ id: "o", agencyRole: "OWNER" }, "o1"),
    ).resolves.toMatchObject({ hasRegistration: false, requiredDocuments: [] });
  });

  it("works out refunds from the payment and the files made so far", async () => {
    const part = (key: string, priceKobo: number) => ({
      key,
      label: key,
      priceKobo,
    });
    const parts = [
      part("CAC_BUSINESS_NAME", 3),
      part("LOGO", 2),
      part("BUSINESS_CARD", 1),
    ];
    const found = {
      id: "o1",
      status: "NAME_REJECTED",
      assignedLawyerId: null,
      items: [{ ...part("STARTER", 6), parts }],
      businessType: "BUSINESS_NAME",
      firstNameDecision: "REJECTED",
      backupNameDecision: "REJECTED",
      payments: [{ status: "PAID" }],
      // A new version is being made, but they already have files.
      logoDesign: { files: { version: 1, files: [] } },
    };
    db.order.findUnique.mockResolvedValue(found);
    db.businessCardDesign.findUnique.mockResolvedValue({
      config: {},
      files: null,
    });
    const owner = { id: "o", agencyRole: "OWNER" as const };
    const { refunds } = await getAdminOrder(owner, "o1");
    expect(refunds?.map((r) => r.refundableKobo)).toEqual([3, 0, 1]);

    db.order.findUnique.mockResolvedValue({
      ...found,
      payments: [{ status: "MISMATCH" }],
    });
    expect((await getAdminOrder(owner, "o1")).refunds).toBeNull();
  });
});
