import { describe, expect, it } from "vitest";

import { splitBundle } from "./bundle-split";

const parts = (...prices: number[]) =>
  prices.map((priceKobo, i) => ({
    key: `P${i}`,
    label: `Part ${i}`,
    priceKobo,
  }));
const shares = (bundle: number, ...prices: number[]) =>
  splitBundle(bundle, parts(...prices))?.map(({ priceKobo }) => priceKobo);

describe("splitBundle", () => {
  it("scales each price to the bundle's, in whole naira", () => {
    // ₦35,000 + ₦30,000 + ₦20,000 sold together for ₦75,000.
    expect(shares(7_500_000, 3_500_000, 3_000_000, 2_000_000)).toEqual([
      3_088_200, 2_647_100, 1_764_700,
    ]);
  });

  it.each([
    [7_500_000, [3_500_000, 3_000_000, 2_000_000]],
    [10_000_000, [1, 1, 1]],
    [7, [3_500_000, 3_000_000, 2_000_000]],
    [7_500_050, [3_333_333, 1, 2_000_001]],
    [9_000_000, [5_000_000, 0, 0]],
  ])("adds up to exactly %i, with no share below zero", (bundle, prices) => {
    const split = shares(bundle, ...prices)!;
    expect(split.reduce((a, b) => a + b, 0)).toBe(bundle);
    expect(Math.min(...split)).toBeGreaterThanOrEqual(0);
  });

  it("has no answer without prices", () => {
    expect(splitBundle(7_500_000, parts(0, 0, 0))).toBeNull();
    expect(splitBundle(7_500_000, [])).toBeNull();
  });
});
