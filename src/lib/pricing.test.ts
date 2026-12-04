import { describe, expect, it } from "vitest";

import { formatPriceK, planPriceK } from "./pricing";

describe("planPriceK", () => {
  it("keeps the monthly price", () => {
    expect(planPriceK(150, "monthly")).toBe(150);
  });

  it("takes 10% off quarterly", () => {
    expect(planPriceK(150, "quarterly")).toBe(135);
    expect(planPriceK(300, "quarterly")).toBe(270);
    expect(planPriceK(550, "quarterly")).toBe(495);
  });
});

describe("formatPriceK", () => {
  it("formats thousands of naira", () => {
    expect(formatPriceK(300)).toBe("₦300k");
  });
});
