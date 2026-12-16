import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  const report = {
    findMany: vi.fn(),
    findUnique: vi.fn(),
    upsert: vi.fn(),
    updateMany: vi.fn(),
  };
  const auditLog = { create: vi.fn() };
  return {
    db: { report, auditLog, $transaction: vi.fn() },
    files: { checkClientUpload: vi.fn(), deleteReplacedFile: vi.fn() },
    syncCurrentUser: vi.fn(),
    cookies: vi.fn(),
    redirect: vi.fn(),
    access: {
      requireAdminClient: vi.fn(),
      requireAdminSection: vi.fn(),
      requireAgencyRole: vi.fn(),
    },
    openPortalPage: vi.fn(),
  };
});
const { db } = mocks;
vi.mock("server-only", () => ({}));
vi.mock("@/server/db", () => ({ db: mocks.db }));
vi.mock("@/server/services/client-files", () => ({
  ...mocks.files,
  startClientUpload: vi.fn(),
}));
vi.mock("@/server/services/users", () => ({
  syncCurrentUser: mocks.syncCurrentUser,
}));
vi.mock("@/server/access", () => mocks.access);
vi.mock("@/server/portal-page", () => ({
  openPortalPage: mocks.openPortalPage,
}));
vi.mock("@sentry/nextjs", () => ({ captureException: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/headers", () => ({ cookies: mocks.cookies, headers: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: mocks.redirect,
  notFound: () => {
    throw new Error("NOT_FOUND");
  },
}));

import { previewReport, saveReportStatus } from "@/app/_actions/client-admin";
import ReportPage from "@/app/portal/(client)/reports/[month]/page";
import { ForbiddenError } from "@/server/errors";

import { listReports, saveReport } from "./reports";

const row = (month: string, status: "DRAFT" | "PUBLISHED") => ({
  id: `report_${month}`,
  month,
  status,
  headline: "Leads grew",
  summary: null,
  numbers: [],
});
const october = row("2026-10", "DRAFT");
const november = row("2026-11", "DRAFT");
const september = row("2026-09", "PUBLISHED");

const form = (values: Record<string, string>) => {
  const data = new FormData();
  for (const [name, value] of Object.entries(values)) data.set(name, value);
  return data;
};

beforeEach(() => {
  vi.resetAllMocks();
  db.$transaction.mockImplementation(async (work: unknown) =>
    typeof work === "function" ? work(db) : work,
  );
  db.report.findMany.mockImplementation(
    async ({ where }: { where: { status?: string } }) =>
      [november, october, september].filter(
        ({ status }) => !where.status || status === where.status,
      ),
  );
});

describe("drafts", () => {
  it("are left out unless asked for", async () => {
    expect(await listReports("client_a")).toEqual([september]);
    expect(await listReports("client_a", { drafts: true })).toHaveLength(3);
  });

  it("are what a new or replaced report starts as", async () => {
    db.report.findUnique.mockResolvedValue({ fileKey: "old.pdf" });
    await saveReport("user_mo", {
      clientId: "client_a",
      month: "2026-09",
      headline: "Corrected",
      summary: "",
      numbers: [],
      fileKey: "new.pdf",
    });
    const { create, update } = db.report.upsert.mock.calls[0][0];
    expect(create.status).toBe("DRAFT");
    expect(update.status).toBe("DRAFT");
  });
});

describe("publishing", () => {
  const publish = () =>
    saveReportStatus(
      null,
      form({ clientId: "client_a", reportId: "r1", status: "PUBLISHED" }),
    );

  it("changes only this client's report, and is logged", async () => {
    mocks.access.requireAdminClient.mockResolvedValue({ id: "user_mo" });
    db.report.updateMany.mockResolvedValue({ count: 1 });
    expect(await publish()).toMatchObject({ ok: true });
    expect(mocks.access.requireAdminClient).toHaveBeenCalledWith(
      "client_a",
      "reports",
    );
    expect(db.report.updateMany).toHaveBeenCalledWith({
      where: { id: "r1", clientId: "client_a" },
      data: { status: "PUBLISHED" },
    });
    expect(db.auditLog.create.mock.calls[0][0].data).toMatchObject({
      actorUserId: "user_mo",
      action: "report.published",
    });

    db.report.updateMany.mockResolvedValue({ count: 0 });
    expect(await publish()).toMatchObject({ ok: false });
  });

  it("is refused without access to the client", async () => {
    mocks.access.requireAdminClient.mockRejectedValue(new ForbiddenError());
    expect(await publish()).toMatchObject({ ok: false });
    expect(db.report.updateMany).not.toHaveBeenCalled();
  });
});

describe("preview as client", () => {
  const open = (agencyRole: string | null, preview: boolean) => {
    mocks.openPortalPage.mockResolvedValue({
      client: { id: "client_a", assignments: [] },
      user: { agencyRole },
    });
    return ReportPage({
      params: Promise.resolve({ month: "2026-11" }),
      searchParams: Promise.resolve(preview ? { preview: "1" } : {}),
    });
  };

  it("shows the OWNER this draft, but no other month's", async () => {
    const { props } = await open("OWNER", true);
    expect(props.selected).toEqual(november);
    expect(props.reports).toEqual([november, september]);
  });

  it.each([
    [null, true],
    ["MANAGER", true],
    ["OWNER", false],
  ])("is not found for %s with preview %s", async (role, preview) => {
    await expect(open(role, preview)).rejects.toThrow("NOT_FOUND");
  });

  it("is started by the OWNER only", async () => {
    mocks.access.requireAgencyRole.mockRejectedValue(new ForbiddenError());
    const request = form({ clientId: "client_a", month: "2026-11" });
    await expect(previewReport(request)).rejects.toThrow(ForbiddenError);
    expect(mocks.access.requireAgencyRole).toHaveBeenCalledWith("OWNER");
    expect(mocks.cookies).not.toHaveBeenCalled();

    const set = vi.fn();
    mocks.access.requireAgencyRole.mockResolvedValue({ id: "user_boss" });
    mocks.cookies.mockResolvedValue({ set });
    await previewReport(request);
    expect(set.mock.calls[0].slice(0, 2)).toEqual([
      "portal_client",
      "client_a",
    ]);
    expect(mocks.redirect).toHaveBeenCalledWith(
      "/portal/reports/2026-11?preview=1",
    );
  });
});
