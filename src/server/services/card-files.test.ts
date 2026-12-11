import { beforeEach, describe, expect, it, vi } from "vitest";

const { db, putObject, recordFilesReady, renderCardFiles } = vi.hoisted(() => ({
  db: {
    $transaction: vi.fn(),
    order: { findUnique: vi.fn() },
    businessCardDesign: { findUnique: vi.fn(), updateMany: vi.fn() },
  },
  putObject: vi.fn(),
  recordFilesReady: vi.fn(),
  renderCardFiles: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/server/db", () => ({ db }));
vi.mock("@sentry/nextjs", () => ({ captureMessage: vi.fn() }));
vi.mock("@/server/integrations/r2/objects", () => ({ putObject }));
vi.mock("@/server/services/files-ready", () => ({ recordFilesReady }));
vi.mock("@/server/services/card-render", () => ({ renderCardFiles }));

import { nameOnlyLogo } from "@/lib/cards/config";
import { CARD_FILES } from "@/lib/cards/files";
import { testCard } from "@/lib/cards/test-config";
import { NotFoundError } from "@/server/errors";

import {
  makeCardFiles,
  openOrderCardFile,
  openTrackedCardFile,
} from "./card-files";

const TOKEN = "f".repeat(64);
const item = (key: string) => ({ key, label: key, priceKobo: 1 });
const CARD = item("BUSINESS_CARD");
const LOGO = item("LOGO");
const order = { id: "o1", number: 7, status: "PAID", items: [LOGO, CARD] };

const withLogo = testCard();
const nameOnly = testCard({
  mode: "name",
  logo: nameOnlyLogo("Crestgate", withLogo),
});
const stored = {
  version: 1,
  files: CARD_FILES.map(({ kind, extension }) => ({
    kind,
    key: `orders/o1/cards/v1/${kind}.${extension}`,
    sizeBytes: 10,
  })),
};
const card = {
  id: "card_1",
  status: "PAID",
  version: 1,
  config: withLogo,
  files: null as object | null,
};
const delivered = { ...card, status: "DELIVERED", files: stored };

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
  db.order.findUnique.mockResolvedValue(order);
  db.businessCardDesign.findUnique.mockResolvedValue(card);
  db.businessCardDesign.updateMany.mockResolvedValue({ count: 1 });
  renderCardFiles.mockResolvedValue(
    Object.fromEntries(CARD_FILES.map(({ kind }) => [kind, Buffer.from("x")])),
  );
  return () => vi.unstubAllEnvs();
});

/** Nothing clean may exist for any of these. */
const UNPAID: [string, object, object][] = [
  ["an unpaid order", { status: "PENDING_PAYMENT" }, card],
  ["a refunded order", { status: "REFUNDED" }, card],
  ["a cancelled order", { status: "CANCELLED" }, card],
  ["a paid order without a card", { items: [LOGO] }, card],
  ["a card whose logo isn't paid for", { items: [CARD] }, card],
];

describe("makeCardFiles", () => {
  it.each(UNPAID)("exports nothing for %s", async (_name, changes, design) => {
    db.order.findUnique.mockResolvedValue({ ...order, ...changes });
    db.businessCardDesign.findUnique.mockResolvedValue(design);
    await expect(makeCardFiles("o1")).resolves.toBe("not-paid");
    expect(renderCardFiles).not.toHaveBeenCalled();
    expect(putObject).not.toHaveBeenCalled();
    expect(db.businessCardDesign.updateMany).not.toHaveBeenCalled();
  });

  it.each([
    ["the card and its logo", [LOGO, CARD], withLogo],
    ["the starter bundle", [item("STARTER")], withLogo],
    ["a name-only card", [CARD], nameOnly],
  ])("stores every file once %s is paid for", async (_name, items, config) => {
    db.order.findUnique.mockResolvedValue({ ...order, items });
    db.businessCardDesign.findUnique.mockResolvedValue({
      ...card,
      status: "DRAFT",
      config,
    });
    await expect(makeCardFiles("o1")).resolves.toBe("delivered");
    expect(renderCardFiles).toHaveBeenCalledWith(config);
    expect(putObject.mock.calls.map(([, key]) => key)).toEqual(
      stored.files.map(({ key }) => key),
    );
    expect(recordFilesReady).toHaveBeenCalledWith(
      db,
      "o1",
      "Your business card files are ready to download.",
    );
  });

  it("doesn't deliver an old version a designer replaced meanwhile", async () => {
    db.businessCardDesign.updateMany.mockResolvedValue({ count: 0 });
    await expect(makeCardFiles("o1")).resolves.toBe("stale");
    expect(recordFilesReady).not.toHaveBeenCalled();
  });

  it("does nothing for orders without a card design, or twice", async () => {
    db.businessCardDesign.findUnique.mockResolvedValue(null);
    await expect(makeCardFiles("o1")).resolves.toBe("no-design");
    db.businessCardDesign.findUnique.mockResolvedValue(delivered);
    await expect(makeCardFiles("o1")).resolves.toBe("delivered");
    expect(renderCardFiles).not.toHaveBeenCalled();
  });

  it("waits when R2 isn't set up", async () => {
    vi.stubEnv("R2_BUCKET", "");
    await expect(makeCardFiles("o1")).resolves.toBe("storage-off");
    expect(renderCardFiles).not.toHaveBeenCalled();
  });
});

describe("downloads", () => {
  it("signs a short link for each file once delivered", async () => {
    db.businessCardDesign.findUnique.mockResolvedValue(delivered);
    for (const { kind, extension } of CARD_FILES) {
      const url = new URL(await openTrackedCardFile(TOKEN, kind));
      expect(url.pathname).toContain(`orders/o1/cards/v1/${kind}.${extension}`);
      expect(url.searchParams.get("X-Amz-Expires")).toBe("300");
    }
  });

  it.each(UNPAID)("are refused for %s", async (_name, changes) => {
    db.order.findUnique.mockResolvedValue({ ...order, ...changes });
    db.businessCardDesign.findUnique.mockResolvedValue(delivered);
    await expect(openTrackedCardFile(TOKEN, "print-pdf")).rejects.toThrow(
      NotFoundError,
    );
    await expect(
      openOrderCardFile({ id: "u1", agencyRole: "OWNER" }, "o1", "print-pdf"),
    ).rejects.toThrow(NotFoundError);
  });

  it("are refused for files still being made, odd names and bad links", async () => {
    await expect(openTrackedCardFile(TOKEN, "print-pdf")).rejects.toThrow(
      NotFoundError,
    );
    db.businessCardDesign.findUnique.mockResolvedValue(delivered);
    for (const [token, kind] of [
      [TOKEN, "../logo/svg"],
      ["nope", "print-pdf"],
    ])
      await expect(openTrackedCardFile(token, kind)).rejects.toThrow(
        NotFoundError,
      );
  });

  it.each([
    ["OWNER", true],
    ["DESIGNER", true],
    ["LAWYER", false],
    ["MANAGER", false],
    ["CREATOR", false],
    [null, false],
  ] as const)("in admin, %s: %s", async (agencyRole, allowed) => {
    db.businessCardDesign.findUnique.mockResolvedValue(delivered);
    const opened = openOrderCardFile({ id: "u1", agencyRole }, "o1", "contact");
    if (allowed) await expect(opened).resolves.toContain("contact.vcf");
    else await expect(opened).rejects.toThrow(NotFoundError);
  });
});
