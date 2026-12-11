import { describe, expect, it } from "vitest";

import {
  acceptedVersions,
  BUNDLE_TERMS,
  CARD_TERMS,
  joinVersions,
  LOGO_TERMS,
  ORDER_TERMS,
  termsFor,
} from "./order-terms";

const itemsOf = (keys: string[]) => keys.map((key) => ({ key }));
const ALL = [ORDER_TERMS, LOGO_TERMS, CARD_TERMS];

describe("termsFor", () => {
  it.each([
    [["LOGO"], [LOGO_TERMS]],
    [["BUSINESS_CARD"], [CARD_TERMS]],
    [
      ["LOGO", "BUSINESS_CARD"],
      [LOGO_TERMS, CARD_TERMS],
    ],
    [["CAC_LTD", "SCUML"], [ORDER_TERMS]],
    [
      ["CAC_LTD", "LOGO"],
      [ORDER_TERMS, LOGO_TERMS],
    ],
    [["CAC_LTD", "LOGO", "BUSINESS_CARD"], ALL],
    [["STARTER"], [BUNDLE_TERMS, ...ALL]],
    [
      ["STARTER", "SCUML"],
      [BUNDLE_TERMS, ...ALL],
    ],
  ])("%s", (keys, terms) => {
    expect(termsFor(itemsOf(keys))).toEqual(terms);
  });
});

describe("acceptedVersions", () => {
  const versions = ALL.map(({ version }) => version);

  it("is every version once all are accepted, and none before", () => {
    expect(acceptedVersions(ALL, versions)).toEqual(versions);
    expect(acceptedVersions(ALL, versions.slice(0, 2))).toEqual([]);
    expect(acceptedVersions(ALL, [])).toEqual([]);
  });

  it("leaves out terms for a service they took off again", () => {
    expect(acceptedVersions([ORDER_TERMS], versions)).toEqual([
      ORDER_TERMS.version,
    ]);
  });
});

it("joinVersions adds new versions once", () => {
  expect(joinVersions("a+b", "b+c")).toBe("a+b+c");
  expect(
    [BUNDLE_TERMS, ...ALL].some(({ version }) => version.includes("+")),
  ).toBe(false);
});

it.each([LOGO_TERMS, CARD_TERMS])(
  "$version covers refunds and faulty files, and never CAC",
  ({ refundPolicy, points }) => {
    expect(refundPolicy).toContain("we refund you in full");
    expect(points).toContain("Faulty or broken files are fixed free.");
    expect([refundPolicy, ...points].join(" ")).not.toContain("CAC");
  },
);
