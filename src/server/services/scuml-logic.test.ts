import { describe, expect, it } from "vitest";

import { SCUML_CATEGORY_PLACEHOLDERS } from "../../../prisma/scuml-categories";

import {
  matchScumlByKeywords,
  NO_CATEGORIES_RESULT,
  toScumlResult,
} from "./scuml-logic";

const rows = SCUML_CATEGORY_PLACEHOLDERS.map((c) => ({
  ...c,
  status: "PENDING_LAWYER_APPROVAL" as const,
}));

describe("matchScumlByKeywords", () => {
  it("matches a required category and keeps the pending flag", () => {
    const result = matchScumlByKeywords(
      "We sell and rent apartments in Lekki and Ajah",
      "LTD",
      rows,
    );
    expect(result).toMatchObject({
      status: "required",
      category: { name: "Real estate agents", pendingApproval: true },
    });
  });

  it("returns not_required when nothing matches", () => {
    const result = matchScumlByKeywords(
      "We bake birthday cakes",
      "BUSINESS_NAME",
      rows,
    );
    expect(result.status).toBe("not_required");
    expect(result.category).toBeNull();
  });

  it("matches whole words only", () => {
    // "landing" must not match "land".
    expect(
      matchScumlByKeywords("We build landing pages", "LTD", rows).status,
    ).toBe("not_required");
  });

  it("treats an incorporated trustee as non-profit", () => {
    expect(
      matchScumlByKeywords("We teach children music", "TRUSTEE", rows).status,
    ).toBe("required");
  });

  it("never says not required when the list is empty", () => {
    expect(matchScumlByKeywords("We sell apartments", "LTD", [])).toEqual(
      NO_CATEGORIES_RESULT,
    );
  });

  it("marks approved categories as not pending", () => {
    const approved = rows.map((c) => ({ ...c, status: "APPROVED" as const }));
    const result = matchScumlByKeywords("Car dealer in Ikeja", "LTD", approved);
    expect(result.category?.pendingApproval).toBe(false);
  });
});

describe("toScumlResult", () => {
  it("takes the category name and approval flag from the table", () => {
    const realEstate = rows.find((r) => r.slug === "real-estate")!;
    const result = toScumlResult(
      {
        status: "required",
        category: { ...realEstate },
        reason: "You sell property.",
        basedOn: "sell apartments",
        followUpQuestion: null,
      },
      rows,
    );
    expect(result.category).toEqual({
      name: "Real estate agents",
      pendingApproval: true,
    });
  });
});
