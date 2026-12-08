import { beforeEach, describe, expect, it, vi } from "vitest";

const { db } = vi.hoisted(() => ({
  db: {
    rateLimitEvent: { count: vi.fn(), create: vi.fn() },
    restrictedWord: { findMany: vi.fn() },
    scumlCategory: { findMany: vi.fn() },
    nameCheck: { create: vi.fn() },
  },
}));
vi.mock("server-only", () => ({}));
vi.mock("@/server/db", () => ({ db }));
vi.mock("@sentry/nextjs", () => ({
  captureException: vi.fn(),
  captureMessage: vi.fn(),
}));
vi.mock("@/server/integrations/domains", () => ({
  lookupDomain: async () => "unknown",
}));

import { runNameCheck } from "./names";

const input = {
  description: "We sell apartments",
  type: "LTD" as const,
  first: "Crestgate Homes Limited",
  backup: "Federal Homes",
};

beforeEach(() => {
  vi.clearAllMocks();
  db.rateLimitEvent.count.mockResolvedValue(0);
  db.restrictedWord.findMany.mockResolvedValue([{ word: "federal" }]);
  db.scumlCategory.findMany.mockResolvedValue([
    {
      id: "cat_1",
      slug: "real-estate",
      name: "Real estate agents",
      keywords: ["apartments"],
      status: "PENDING_LAWYER_APPROVAL",
    },
  ]);
  db.nameCheck.create.mockResolvedValue({ id: "check_1" });
});

describe("runNameCheck", () => {
  it("saves the names, rules result and SCUML match", async () => {
    const report = await runNameCheck(input, "10.0.0.1");
    expect(report.scuml?.categoryName).toBe("Real estate agents");
    expect(db.nameCheck.create).toHaveBeenCalledWith({
      data: {
        description: "We sell apartments",
        businessType: "LTD",
        firstName: "Crestgate Homes Limited",
        backupName: "Federal Homes",
        rulesResult: {
          first: { passed: true, issues: [] },
          backup: {
            passed: false,
            issues: [
              expect.objectContaining({ rule: "ending" }),
              expect.objectContaining({ rule: "restricted-word" }),
            ],
          },
        },
        scumlCategoryId: "cat_1",
        scumlBasedOn: "apartments",
      },
      select: { id: true },
    });
    expect(report.checkId).toBe("check_1");
  });

  it("saves a null match, with no card, when no category fits", async () => {
    const report = await runNameCheck(
      { ...input, description: "We bake cakes" },
      "10.0.0.1",
    );
    expect(report.scuml).toBeNull();
    expect(db.nameCheck.create.mock.calls[0][0].data).toMatchObject({
      scumlCategoryId: null,
      scumlBasedOn: null,
    });
  });

  it("still shows results when the record can't be saved", async () => {
    db.nameCheck.create.mockRejectedValue(new Error("db down"));
    const report = await runNameCheck(input, "10.0.0.1");
    expect(report.first.verdict).toBe("rules-passed");
    expect(report.checkId).toBeNull();
  });
});
