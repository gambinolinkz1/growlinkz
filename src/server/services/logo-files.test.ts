import { beforeEach, describe, expect, it, vi } from "vitest";

const { db, putObject, renderLogoFiles, send } = vi.hoisted(() => ({
  db: {
    $transaction: vi.fn(),
    order: { findUnique: vi.fn(), updateMany: vi.fn() },
    logoDesign: { updateMany: vi.fn() },
    orderUpdate: { create: vi.fn(), findFirst: vi.fn() },
  },
  putObject: vi.fn(),
  renderLogoFiles: vi.fn(),
  send: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/server/db", () => ({ db }));
vi.mock("@/inngest/client", () => ({ inngest: { send } }));
vi.mock("@sentry/nextjs", () => ({ captureMessage: vi.fn() }));
vi.mock("@/server/integrations/r2/objects", () => ({ putObject }));
vi.mock("@/server/services/logo-render", () => ({ renderLogoFiles }));

import { LOGO_FILES } from "@/lib/logo/files";
import { testLogo } from "@/lib/logo/test-config";
import { NotFoundError } from "@/server/errors";

import {
  announceLogoFiles,
  makeLogoFiles,
  openOrderLogoFile,
  openTrackedLogoFile,
} from "./logo-files";

const TOKEN = "f".repeat(64);
const LOGO = { key: "LOGO", label: "Logo", priceKobo: 1 };
const CARDS = { key: "BUSINESS_CARD", label: "Cards", priceKobo: 1 };
const CAC = { key: "CAC_LTD", label: "CAC", priceKobo: 1 };
const STARTER = { key: "STARTER", label: "Starter", priceKobo: 1 };

function order({ status = "PAID", items = [CAC, LOGO], design = {} } = {}) {
  return {
    number: 7,
    status,
    items,
    logoDesign: {
      id: "design_1",
      status: "PAID",
      version: 1,
      config: testLogo(),
      files: null,
      ...design,
    },
  };
}
const stored = {
  version: 1,
  files: LOGO_FILES.map(({ kind, extension }) => ({
    kind,
    key: `orders/o1/logo/v1/${kind}.${extension}`,
    sizeBytes: 10,
  })),
};
const delivered = { status: "DELIVERED", files: stored };

beforeEach(() => {
  vi.resetAllMocks();
  for (const name of [
    "R2_ACCOUNT_ID",
    "R2_ACCESS_KEY_ID",
    "R2_SECRET_ACCESS_KEY",
    "R2_BUCKET",
  ])
    vi.stubEnv(name, "test");
  db.$transaction.mockImplementation((run) => run(db));
  db.logoDesign.updateMany.mockResolvedValue({ count: 1 });
  renderLogoFiles.mockResolvedValue(
    Object.fromEntries(LOGO_FILES.map(({ kind }) => [kind, Buffer.from("x")])),
  );
  return () => vi.unstubAllEnvs();
});

const UNPAID: [string, object][] = [
  ["an unpaid order", { status: "PENDING_PAYMENT" }],
  ["a refunded order", { status: "REFUNDED" }],
  ["a cancelled order", { status: "CANCELLED" }],
  ["a paid order without a logo", { items: [CAC] }],
];

describe("makeLogoFiles", () => {
  it.each(UNPAID)("draws nothing for %s", async (_name, changes) => {
    db.order.findUnique.mockResolvedValue(order(changes));
    await expect(makeLogoFiles("o1")).resolves.toBe("not-paid");
    expect(renderLogoFiles).not.toHaveBeenCalled();
    expect(putObject).not.toHaveBeenCalled();
    expect(db.logoDesign.updateMany).not.toHaveBeenCalled();
  });

  it.each([
    ["a logo", [CAC, LOGO]],
    ["the starter bundle", [STARTER]],
  ])("stores every file once %s is paid for", async (_name, items) => {
    db.order.findUnique.mockResolvedValue(
      order({ items, design: { status: "DRAFT" } }),
    );
    await expect(makeLogoFiles("o1")).resolves.toBe("delivered");
    expect(putObject.mock.calls.map(([, key]) => key)).toEqual(
      stored.files.map(({ key }) => key),
    );
    expect(db.logoDesign.updateMany).toHaveBeenLastCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: "DELIVERED" }),
      }),
    );
    expect(db.orderUpdate.create).toHaveBeenCalledOnce();
  });

  it("completes a logo-only order", async () => {
    db.order.findUnique.mockResolvedValue(order({ items: [LOGO] }));
    db.order.updateMany.mockResolvedValue({ count: 1 });
    await expect(makeLogoFiles("o1")).resolves.toBe("delivered");
    expect(db.order.updateMany).toHaveBeenCalledWith({
      where: { id: "o1", status: "PAID" },
      data: { status: "COMPLETED" },
    });
    expect(db.orderUpdate.create.mock.calls[0][0].data).toMatchObject({
      kind: "STATUS",
      status: "COMPLETED",
      public: true,
    });
  });

  it.each([
    ["a registration", [CAC, LOGO]],
    ["business cards", [LOGO, CARDS]],
  ])("leaves the status alone with %s on the order", async (_name, items) => {
    db.order.findUnique.mockResolvedValue(order({ items }));
    await expect(makeLogoFiles("o1")).resolves.toBe("delivered");
    expect(db.order.updateMany).not.toHaveBeenCalled();
    expect(db.orderUpdate.create.mock.calls[0][0].data.kind).toBe("NOTE");
  });

  it("only adds a note when a completed logo is replaced", async () => {
    db.order.findUnique.mockResolvedValue(
      order({ items: [LOGO], status: "COMPLETED", design: { version: 2 } }),
    );
    db.order.updateMany.mockResolvedValue({ count: 0 });
    await makeLogoFiles("o1");
    expect(db.orderUpdate.create.mock.calls[0][0].data).toMatchObject({
      kind: "NOTE",
      message: expect.stringContaining("updated your logo"),
    });
  });

  it("doesn't deliver an old version a designer replaced meanwhile", async () => {
    db.order.findUnique.mockResolvedValue(order());
    db.logoDesign.updateMany.mockResolvedValue({ count: 0 });
    await expect(makeLogoFiles("o1")).resolves.toBe("stale");
    expect(db.orderUpdate.create).not.toHaveBeenCalled();
  });

  it("waits when R2 isn't set up, and does nothing twice", async () => {
    db.order.findUnique.mockResolvedValue(order({ design: delivered }));
    await expect(makeLogoFiles("o1")).resolves.toBe("delivered");
    vi.stubEnv("R2_BUCKET", "");
    db.order.findUnique.mockResolvedValue(order());
    await expect(makeLogoFiles("o1")).resolves.toBe("storage-off");
    expect(putObject).not.toHaveBeenCalled();
  });
});

describe("announceLogoFiles", () => {
  it("queues the email for an unsent completion, and nothing otherwise", async () => {
    db.orderUpdate.findFirst.mockResolvedValueOnce({ id: "upd_1" });
    await announceLogoFiles("o1");
    await announceLogoFiles("o1");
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
});

describe("downloads", () => {
  it.each(UNPAID)(
    "refuses %s, even if files were made before",
    async (_name, changes) => {
      db.order.findUnique.mockResolvedValue(
        order({ ...changes, design: delivered }),
      );
      await expect(openTrackedLogoFile(TOKEN, "svg")).rejects.toThrow(
        NotFoundError,
      );
      await expect(
        openOrderLogoFile({ id: "u1", agencyRole: "OWNER" }, "o1", "svg"),
      ).rejects.toThrow(NotFoundError);
    },
  );

  it("refuses until the files are made, and unknown kinds and tokens", async () => {
    db.order.findUnique.mockResolvedValue(order());
    await expect(openTrackedLogoFile(TOKEN, "svg")).rejects.toThrow(
      NotFoundError,
    );
    db.order.findUnique.mockResolvedValue(order({ design: delivered }));
    await expect(openTrackedLogoFile(TOKEN, "../svg")).rejects.toThrow(
      NotFoundError,
    );
    db.order.findUnique.mockClear();
    await expect(openTrackedLogoFile("12", "svg")).rejects.toThrow(
      NotFoundError,
    );
    expect(db.order.findUnique).not.toHaveBeenCalled();
  });

  it("signs a five-minute attachment link once paid", async () => {
    db.order.findUnique.mockResolvedValue(order({ design: delivered }));
    const url = new URL(await openTrackedLogoFile(TOKEN, "png-1024"));
    expect(url.pathname).toContain("orders/o1/logo/v1/png-1024.png");
    expect(url.searchParams.get("X-Amz-Expires")).toBe("300");
    expect(url.searchParams.get("response-content-disposition")).toContain(
      "attachment",
    );
  });

  it.each([
    ["OWNER", true],
    ["DESIGNER", true],
    ["LAWYER", false],
    ["MANAGER", false],
    ["CREATOR", false],
    [null, false],
  ] as const)("admin downloads as %s: %s", async (agencyRole, allowed) => {
    db.order.findUnique.mockResolvedValue(order({ design: delivered }));
    const opened = openOrderLogoFile({ id: "u1", agencyRole }, "o1", "svg");
    if (allowed) await expect(opened).resolves.toContain("https://");
    else await expect(opened).rejects.toThrow(NotFoundError);
  });
});
