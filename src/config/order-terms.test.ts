import { describe, expect, it } from "vitest";

import {
  CARD_TERMS,
  LOGO_AND_CARD_TERMS,
  LOGO_TERMS,
  ORDER_TERMS,
  termsFor,
} from "./order-terms";

describe("termsFor", () => {
  it.each([
    [["LOGO"], LOGO_TERMS],
    [["BUSINESS_CARD"], CARD_TERMS],
    [["LOGO", "BUSINESS_CARD"], LOGO_AND_CARD_TERMS],
    [["CAC_LTD", "LOGO", "BUSINESS_CARD"], ORDER_TERMS],
    [["STARTER"], ORDER_TERMS],
  ])("%s", (keys, terms) => {
    expect(termsFor(keys.map((key) => ({ key })))).toBe(terms);
  });
});

it.each([LOGO_TERMS, CARD_TERMS, LOGO_AND_CARD_TERMS])(
  "$version covers refunds and faulty files, and never CAC",
  ({ refundPolicy, points }) => {
    expect(refundPolicy).toContain("we refund you in full");
    expect(points).toContain("Faulty or broken files are fixed free.");
    expect([refundPolicy, ...points].join(" ")).not.toContain("CAC");
  },
);
