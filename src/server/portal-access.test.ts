import { beforeEach, describe, expect, it, vi } from "vitest";

const { db, syncCurrentUser } = vi.hoisted(() => ({
  db: {
    clientMembership: { findUnique: vi.fn() },
    clientAssignment: { findUnique: vi.fn() },
    lead: { findMany: vi.fn(), groupBy: vi.fn(), updateMany: vi.fn() },
    report: { findFirst: vi.fn() },
    invoice: { findFirst: vi.fn() },
    invoicePayment: { create: vi.fn() },
    changeRequest: { updateMany: vi.fn() },
  },
  syncCurrentUser: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/server/db", () => ({ db }));
vi.mock("@/server/services/users", () => ({ syncCurrentUser }));
vi.mock("@sentry/nextjs", () => ({ captureException: vi.fn() }));
const revalidatePath = vi.hoisted(() => vi.fn());
vi.mock("next/cache", () => ({ revalidatePath }));
vi.mock("next/headers", () => ({ cookies: vi.fn(), headers: vi.fn() }));

import { GET as exportLeads } from "@/app/portal/files/[clientId]/leads/route";
import { GET as openReportFile } from "@/app/portal/files/[clientId]/reports/[reportId]/route";
import { saveLeadStatus } from "@/app/_actions/portal";

import { requireAdminClient, requirePortalAccess } from "./access";
import {
  canViewPortalPage,
  clientScope,
  type AgencyRole,
  type PortalPage,
} from "./access-policy";
import { ForbiddenError, NotFoundError } from "./errors";
import { setRequestStatus } from "./services/change-requests";
import { createInvoiceCheckout } from "./services/invoices";

const ada = { id: "user_ada", agencyRole: null as AgencyRole | null };
type Ids = { where: { userId_clientId: { userId: string; clientId: string } } };

/** Ada belongs to client_a only. Client B exists too. */
beforeEach(() => {
  vi.resetAllMocks();
  syncCurrentUser.mockResolvedValue(ada);
  db.clientMembership.findUnique.mockImplementation(async ({ where }: Ids) => {
    const { userId, clientId } = where.userId_clientId;
    return userId === ada.id && clientId === "client_a" ? { id: "m1" } : null;
  });
  db.clientAssignment.findUnique.mockResolvedValue(null);
  db.lead.findMany.mockResolvedValue([]);
});

describe("another client's data", () => {
  it("opens every page of her own client and none of another's", async () => {
    for (const page of ["dashboard", "leads", "reports", "billing"] as const) {
      await expect(requirePortalAccess("client_a", page)).resolves.toBe(ada);
      await expect(requirePortalAccess("client_b", page)).rejects.toThrow(
        ForbiddenError,
      );
    }
  });

  it("is refused to people who aren't signed in", async () => {
    syncCurrentUser.mockResolvedValue(null);
    await expect(requirePortalAccess("client_a", "leads")).rejects.toThrow(
      ForbiddenError,
    );
  });

  it("can't be exported by changing the address", async () => {
    const get = (clientId: string) =>
      exportLeads(new Request("https://growlinkz.test/x"), {
        params: Promise.resolve({ clientId }),
      });
    expect((await get("client_b")).status).toBe(404);
    expect(db.lead.findMany).not.toHaveBeenCalled();
    expect((await get("client_a")).status).toBe(200);
    expect(db.lead.findMany.mock.calls[0][0].where).toEqual({
      clientId: "client_a",
    });
  });

  it("isn't found by pairing her client with another's report", async () => {
    const get = (clientId: string) =>
      openReportFile(new Request("https://growlinkz.test/x"), {
        params: Promise.resolve({ clientId, reportId: "report_of_b" }),
      });
    expect((await get("client_b")).status).toBe(404);
    expect(db.report.findFirst).not.toHaveBeenCalled();
    db.report.findFirst.mockResolvedValue(null);
    expect((await get("client_a")).status).toBe(404);
    expect(db.report.findFirst.mock.calls[0][0].where).toEqual({
      id: "report_of_b",
      clientId: "client_a",
      status: "PUBLISHED",
    });
  });

  it("only lets the team open a draft report's PDF", async () => {
    db.report.findFirst.mockResolvedValue(null);
    db.clientAssignment.findUnique.mockResolvedValue({ id: "a1" });
    for (const agencyRole of ["OWNER", "MANAGER"] as const) {
      db.report.findFirst.mockClear();
      syncCurrentUser.mockResolvedValue({ id: "user_team", agencyRole });
      await openReportFile(new Request("https://growlinkz.test/x"), {
        params: Promise.resolve({ clientId: "client_a", reportId: "r1" }),
      });
      expect(db.report.findFirst.mock.calls[0][0].where).toEqual({
        id: "r1",
        clientId: "client_a",
      });
    }
  });

  it("can't be changed: lead status is scoped to the checked client", async () => {
    const save = (clientId: string) => {
      const form = new FormData();
      form.set("clientId", clientId);
      form.set("leadId", "lead_of_b");
      form.set("status", "WON");
      return saveLeadStatus(null, form);
    };
    expect(await save("client_b")).toMatchObject({ ok: false });
    expect(db.lead.updateMany).not.toHaveBeenCalled();

    db.lead.updateMany.mockResolvedValue({ count: 0 });
    expect(await save("client_a")).toMatchObject({ ok: false });
    expect(db.lead.updateMany).toHaveBeenCalledWith({
      where: { id: "lead_of_b", clientId: "client_a" },
      data: { status: "WON" },
    });
  });

  it("can't be paid for through her own client", async () => {
    vi.stubEnv("PAYSTACK_SECRET_KEY", "sk_test_unit");
    db.invoice.findFirst.mockResolvedValue(null);
    await expect(
      createInvoiceCheckout(
        { clientId: "client_a", invoiceId: "invoice_of_b" },
        { callbackUrl: "https://x.test", cancelUrl: "https://x.test" },
      ),
    ).rejects.toThrow(NotFoundError);
    expect(db.invoice.findFirst).toHaveBeenCalledWith({
      where: { id: "invoice_of_b", clientId: "client_a" },
    });
    expect(db.invoicePayment.create).not.toHaveBeenCalled();
    vi.unstubAllEnvs();
  });
});

describe("the team", () => {
  it("needs the section and, unless OWNER, an assignment", async () => {
    await expect(requireAdminClient("client_a")).rejects.toThrow(
      ForbiddenError,
    );
    const manager = { id: "user_mo", agencyRole: "MANAGER" };
    syncCurrentUser.mockResolvedValue(manager);
    await expect(requireAdminClient("client_a")).rejects.toThrow(
      ForbiddenError,
    );
    db.clientAssignment.findUnique.mockResolvedValue({ id: "a1" });
    await expect(requireAdminClient("client_a")).resolves.toBe(manager);

    syncCurrentUser.mockResolvedValue({ id: "u", agencyRole: "CREATOR" });
    await expect(requireAdminClient("client_a")).rejects.toThrow(
      ForbiddenError,
    );
  });

  it.each<[AgencyRole | null, PortalPage, boolean]>([
    [null, "billing", true],
    ["OWNER", "billing", true],
    ["MANAGER", "billing", false],
    ["MANAGER", "leads", true],
    ["CREATOR", "leads", false],
    ["LAWYER", "dashboard", false],
    ["DESIGNER", "website", false],
  ])("%s previewing %s: %s", (role, page, allowed) => {
    expect(canViewPortalPage(role, page)).toBe(allowed);
  });

  it("lists only the clients each person may see", () => {
    const scope = (agencyRole: AgencyRole | null) =>
      clientScope({ id: "u1", agencyRole });
    expect(scope("OWNER")).toEqual({});
    expect(scope("MANAGER")).toEqual({
      assignments: { some: { userId: "u1" } },
    });
    expect(scope(null)).toEqual({ memberships: { some: { userId: "u1" } } });
    expect(scope("LAWYER")).toEqual({ id: { in: [] } });
    expect(scope("DESIGNER")).toEqual({ id: { in: [] } });
  });

  it("updates change requests of a manager's own clients only", async () => {
    db.changeRequest.updateMany.mockResolvedValue({ count: 0 });
    await expect(
      setRequestStatus(
        { id: "user_mo", agencyRole: "MANAGER" },
        { requestId: "r1", status: "DONE" },
      ),
    ).rejects.toThrow(NotFoundError);
    expect(db.changeRequest.updateMany.mock.calls[0][0].where).toEqual({
      id: "r1",
      client: { assignments: { some: { userId: "user_mo" } } },
    });
  });
});
