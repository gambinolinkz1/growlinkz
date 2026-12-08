import { describe, expect, it } from "vitest";

import { SCUML_CATEGORY_PLACEHOLDERS } from "../../../prisma/scuml-categories";

import { matchScumlCategory, toScumlCard } from "./scuml-logic";

const rows = SCUML_CATEGORY_PLACEHOLDERS.map((c) => ({
  ...c,
  id: `id-${c.slug}`,
  status: "PENDING_LAWYER_APPROVAL" as const,
}));

describe("matchScumlCategory", () => {
  it("matches a category by keyword", () => {
    const match = matchScumlCategory(
      "We sell and rent apartments in Lekki and Ajah",
      "LTD",
      rows,
    );
    expect(match?.category.slug).toBe("real-estate");
    expect(match?.basedOn).toBeTruthy();
  });

  it("returns null when nothing matches", () => {
    expect(
      matchScumlCategory("We bake birthday cakes", "BUSINESS_NAME", rows),
    ).toBeNull();
  });

  it("matches whole words only", () => {
    // "landing" must not match "land".
    expect(
      matchScumlCategory("We build landing pages", "LTD", rows),
    ).toBeNull();
  });

  it("treats an incorporated trustee as non-profit", () => {
    expect(
      matchScumlCategory("We teach children music", "TRUSTEE", rows),
    ).toMatchObject({ category: { slug: "non-profit" }, basedOn: null });
  });

  it("never invents a category when the table is empty", () => {
    expect(matchScumlCategory("We sell apartments", "TRUSTEE", [])).toBeNull();
  });
});

describe("toScumlCard", () => {
  it("has no card without a match", () => {
    expect(toScumlCard(null)).toBeNull();
  });

  it("shows the category, and whether the lawyer has approved it", () => {
    const category = rows.find((r) => r.slug === "real-estate")!;
    expect(toScumlCard({ category, basedOn: "apartments" })).toEqual({
      required: true,
      categoryName: "Real estate agents",
      pendingApproval: true,
      reason: category.reason,
      basedOn: "apartments",
    });
    expect(
      toScumlCard({
        category: { ...category, status: "APPROVED" },
        basedOn: null,
      })?.pendingApproval,
    ).toBe(false);
  });
});
