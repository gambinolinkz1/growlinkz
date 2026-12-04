import { describe, expect, it } from "vitest";

import { SCUML_CATEGORY_PLACEHOLDERS } from "../../../prisma/scuml-categories";

import { classifyScuml } from "./scuml-logic";

const categories = SCUML_CATEGORY_PLACEHOLDERS.map((c) => ({
  ...c,
  status: "PENDING_LAWYER_APPROVAL" as const,
}));

describe("classifyScuml", () => {
  it("matches a required category and keeps the pending flag", () => {
    const result = classifyScuml(
      "We sell and rent apartments in Lekki and Ajah",
      "LTD",
      categories,
    );
    expect(result).toMatchObject({
      status: "required",
      category: { name: "Real estate agents", pendingApproval: true },
    });
  });

  it("returns not-required when nothing matches", () => {
    expect(classifyScuml("We bake birthday cakes", "BUSINESS_NAME", categories))
      .toEqual({ status: "not-required" });
  });

  it("matches whole words only", () => {
    // "rental" alone must not match "rent", "landing" must not match "land".
    expect(classifyScuml("We build landing pages", "LTD", categories)).toEqual({
      status: "not-required",
    });
  });

  it("treats an incorporated trustee as non-profit", () => {
    const result = classifyScuml("We teach children music", "TRUSTEE", categories);
    expect(result.status).toBe("required");
  });

  it("only returns categories from the list it was given", () => {
    expect(classifyScuml("We sell apartments", "LTD", [])).toEqual({
      status: "not-required",
    });
  });

  it("marks approved categories as not pending", () => {
    const approved = categories.map((c) => ({ ...c, status: "APPROVED" as const }));
    const result = classifyScuml("Car dealer in Ikeja", "LTD", approved);
    expect(result.status).not.toBe("not-required");
    if (result.status !== "not-required") {
      expect(result.category.pendingApproval).toBe(false);
    }
  });
});
