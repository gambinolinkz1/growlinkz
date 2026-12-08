import { describe, expect, it } from "vitest";

import { getCacLookupProvider } from "@/server/integrations/cac-lookup";
import { mockDomainCheckProvider } from "@/server/integrations/domains";

import {
  checkName,
  findRestrictedWords,
  ideaNameProblem,
  nameStem,
  requiredEnding,
  suffixIssue,
  type NameCheckDeps,
} from "./names-logic";

const deps: NameCheckDeps = {
  cac: getCacLookupProvider("mock"),
  domains: mockDomainCheckProvider,
};

describe("nameStem", () => {
  it("drops the suffix and keeps the first word", () => {
    expect(nameStem("Crestgate Homes Limited")).toBe("crestgate");
    expect(nameStem("O’Neil & Sons Ltd")).toBe("oneil");
  });
});

describe("findRestrictedWords", () => {
  it("finds whole words only", () => {
    expect(findRestrictedWords("Federal Homes Limited")).toEqual(["federal"]);
    expect(findRestrictedWords("Bankside Homes Limited")).toEqual([]);
  });
});

describe("suffixIssue", () => {
  it("requires Limited or Ltd for a limited company", () => {
    expect(suffixIssue("Crestgate Homes", "LTD")).toMatch(/must end/);
    expect(suffixIssue("Crestgate Homes Ltd", "LTD")).toBeNull();
  });

  it("stops other types from using Limited", () => {
    expect(suffixIssue("Crestgate Homes Limited", "BUSINESS_NAME")).toMatch(
      /Only a limited company/,
    );
    expect(suffixIssue("Crestgate Homes", "BUSINESS_NAME")).toBeNull();
  });
});

describe("checkName", () => {
  it("marks a clean name as clear", async () => {
    const result = await checkName(deps, "Crestgate Homes Limited", "LTD");
    expect(result.verdict).toBe("clear");
    expect(result.checks.map((c) => c.tone)).toEqual([
      "good",
      "good",
      "neutral",
    ]);
  });

  it("marks an exact CAC match as taken", async () => {
    const result = await checkName(deps, "Nestwell Homes Limited", "LTD");
    expect(result.verdict).toBe("taken");
    expect(result.checks[0]).toMatchObject({
      value: "Registered",
      tone: "bad",
    });
  });

  it("marks similar names as risky", async () => {
    const result = await checkName(deps, "Keystone Homes Limited", "LTD");
    expect(result.verdict).toBe("risky");
    expect(result.checks[0].value).toBe("2 similar");
    expect(result.checks[1]).toMatchObject({
      value: "keystone.com.ng",
      note: "Taken",
    });
  });

  it("offers .com when .com.ng is taken", async () => {
    const result = await checkName(deps, "Nestwell Foods Limited", "LTD");
    expect(result.checks[1]).toMatchObject({
      value: "nestwell.com",
      tone: "warn",
    });
    expect(result.verdict).toBe("clear");
  });

  it("flags restricted words and a wrong suffix", async () => {
    const result = await checkName(deps, "Federal Homes", "LTD");
    expect(result.verdict).toBe("risky");
    expect(result.detail).toMatch(/restricted word/);
    expect(result.detail).toMatch(/must end/);
  });
});

describe("Instagram handle", () => {
  it("is suggested but marked not verified", async () => {
    const result = await checkName(deps, "Crestgate Homes Limited", "LTD");
    expect(result.checks[2]).toEqual({
      label: "Instagram",
      value: "@crestgate",
      note: "Not verified",
      tone: "neutral",
    });
  });
});

describe("ideaNameProblem", () => {
  it("accepts a name that follows the rules for its type", () => {
    expect(ideaNameProblem("Crestgate Homes Limited", "LTD")).toBeNull();
    expect(ideaNameProblem("Crestgate Homes", "BUSINESS_NAME")).toBeNull();
  });

  it("rejects a wrong ending, restricted words and odd characters", () => {
    expect(ideaNameProblem("Crestgate Homes", "LTD")).toMatch(/must end/);
    expect(ideaNameProblem("Crestgate Limited", "TRUSTEE")).toMatch(
      /Only a limited/,
    );
    expect(ideaNameProblem("National Homes Limited", "LTD")).toMatch(
      /restricted/,
    );
    expect(ideaNameProblem("Crest$gate Ltd", "LTD")).toMatch(/letters/);
  });

  it("asks for Limited only for a company", () => {
    expect(requiredEnding("LTD")).toBe("Limited");
    expect(requiredEnding("BUSINESS_NAME")).toBeNull();
  });
});
