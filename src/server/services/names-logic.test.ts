import { describe, expect, it } from "vitest";

import {
  checkRules,
  findRestrictedWords,
  ideaNameProblem,
  nameStem,
  requiredEnding,
  suffixIssue,
} from "./names-logic";

const restricted = ["federal", "national", "bank"];

describe("nameStem", () => {
  it("drops the suffix and keeps the first word", () => {
    expect(nameStem("Crestgate Homes Limited")).toBe("crestgate");
    expect(nameStem("O’Neil & Sons Ltd")).toBe("oneil");
  });

  it("drops accents, not the letters under them", () => {
    expect(nameStem("Ọlá Foods")).toBe("ola");
  });

  it("is empty when only a suffix is left", () => {
    expect(nameStem("Ventures Limited")).toBe("");
  });
});

describe("findRestrictedWords", () => {
  it("finds whole words from the given list only", () => {
    expect(findRestrictedWords("Federal Homes Limited", restricted)).toEqual([
      "federal",
    ]);
    expect(findRestrictedWords("Bankside Homes", restricted)).toEqual([]);
    expect(findRestrictedWords("Federal Homes", [])).toEqual([]);
  });
});

describe("suffixIssue", () => {
  it("requires Limited or Ltd for a limited company", () => {
    expect(suffixIssue("Crestgate Homes", "LTD")).toMatch(/must end/);
    expect(suffixIssue("Limited Homes", "LTD")).toMatch(/must end/);
    expect(suffixIssue("Limited", "LTD")).toMatch(/must end/);
    expect(suffixIssue("Crestgate Homes Ltd", "LTD")).toBeNull();
    expect(suffixIssue("Crestgate LIMITED", "LTD")).toBeNull();
  });

  it("stops other types from using Limited", () => {
    expect(suffixIssue("Crestgate Homes Limited", "BUSINESS_NAME")).toMatch(
      /Only a limited company/,
    );
    expect(suffixIssue("Crestgate Homes", "BUSINESS_NAME")).toBeNull();
  });
});

describe("checkRules", () => {
  it("passes a name with no issues", () => {
    expect(checkRules("Crestgate Homes Limited", "LTD", restricted)).toEqual({
      passed: true,
      issues: [],
    });
  });

  it("rejects a one-word business name, but only for that type", () => {
    const rules = (name: string, type: "BUSINESS_NAME" | "TRUSTEE") =>
      checkRules(name, type, restricted).issues.map((i) => i.rule);
    expect(rules("Crestgate", "BUSINESS_NAME")).toEqual(["one-word"]);
    expect(rules("Crestgate &", "BUSINESS_NAME")).toEqual(["one-word"]);
    expect(rules("Crestgate Homes", "BUSINESS_NAME")).toEqual([]);
    expect(rules("Crestgate", "TRUSTEE")).toEqual([]);
  });

  it("reports every issue at once", () => {
    const result = checkRules("Federal Bank Homes", "LTD", restricted);
    expect(result.passed).toBe(false);
    expect(result.issues.map((i) => i.rule)).toEqual([
      "ending",
      "restricted-word",
    ]);
    expect(result.issues[1].message).toBe(
      "“federal”, “bank” are restricted words and may need approval.",
    );
  });
});

describe("ideaNameProblem", () => {
  it("accepts a name that follows the rules for its type", () => {
    expect(
      ideaNameProblem("Crestgate Homes Limited", "LTD", restricted),
    ).toBeNull();
  });

  it("rejects rule breaks and odd characters", () => {
    expect(ideaNameProblem("Crestgate Homes", "LTD", restricted)).toMatch(
      /must end/,
    );
    expect(ideaNameProblem("Crestgate", "BUSINESS_NAME", restricted)).toMatch(
      /more than one word/,
    );
    expect(
      ideaNameProblem("National Homes Limited", "LTD", restricted),
    ).toMatch(/restricted/);
    expect(ideaNameProblem("Crest$gate Ltd", "LTD", restricted)).toMatch(
      /letters/,
    );
  });

  it("asks for Limited only for a company", () => {
    expect(requiredEnding("LTD")).toBe("Limited");
    expect(requiredEnding("BUSINESS_NAME")).toBeNull();
  });
});
