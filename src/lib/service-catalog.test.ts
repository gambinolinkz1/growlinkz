import { describe, expect, it } from "vitest";

import {
  canOrder,
  defaultSelection,
  formatOrderNumber,
  hasRegistration,
  offersFor,
  priceOrder,
  SERVICE_KEYS,
  toggleService,
  type ServiceOffer,
} from "./service-catalog";

const PRICES = [
  7_500_000, 3_500_000, 8_000_000, 2_500_000, 3_000_000, 2_000_000,
];
const offers: ServiceOffer[] = SERVICE_KEYS.map((key, i) => ({
  key,
  label: key,
  description: "",
  priceKobo: PRICES[i],
}));
const without = (key: string) => offers.filter((o) => o.key !== key);

describe("priceOrder", () => {
  it("adds up the picked services in kobo", () => {
    expect(priceOrder("LTD", ["SCUML", "CAC_LTD", "LOGO"], offers)).toEqual({
      ok: true,
      totalKobo: 13_500_000,
      items: [
        { key: "CAC_LTD", label: "CAC_LTD", priceKobo: 8_000_000 },
        { key: "SCUML", label: "SCUML", priceKobo: 2_500_000 },
        { key: "LOGO", label: "LOGO", priceKobo: 3_000_000 },
      ],
    });
  });

  it("charges the bundle price, with SCUML on top", () => {
    expect(
      priceOrder("BUSINESS_NAME", ["STARTER", "SCUML"], offers),
    ).toMatchObject({ ok: true, totalKobo: 10_000_000 });
  });

  it.each([
    ["no registration", "LTD", ["SCUML"], offers],
    ["nothing", "LTD", [], offers],
    [
      "two registrations",
      "BUSINESS_NAME",
      ["CAC_BUSINESS_NAME", "STARTER"],
      offers,
    ],
    ["the wrong registration", "LTD", ["CAC_BUSINESS_NAME"], offers],
    ["the BN bundle for a company", "LTD", ["STARTER"], offers],
    ["a repeat", "LTD", ["CAC_LTD", "LOGO", "LOGO"], offers],
    ["something in the bundle", "BUSINESS_NAME", ["STARTER", "LOGO"], offers],
    ["a service switched off", "LTD", ["CAC_LTD", "LOGO"], without("LOGO")],
    ["a trustee registration", "TRUSTEE", ["CAC_LTD"], offers],
  ] as const)("refuses %s", (_name, type, selected, onSale) => {
    expect(priceOrder(type, [...selected], onSale).ok).toBe(false);
  });
});

describe("a branding-only order", () => {
  it.each([
    ["a logo", ["LOGO"], 3_000_000],
    ["business cards", ["BUSINESS_CARD"], 2_000_000],
    ["both", ["LOGO", "BUSINESS_CARD"], 5_000_000],
  ] as const)("can be just %s", (_name, selected, totalKobo) => {
    const priced = priceOrder(null, [...selected], offers);
    expect(priced).toMatchObject({ ok: true, totalKobo });
    expect(priced.ok && hasRegistration(priced.items)).toBe(false);
  });

  it.each([
    ["nothing", []],
    ["a registration", ["CAC_LTD"]],
    ["the bundle", ["STARTER"]],
    ["SCUML, which needs a registration", ["SCUML"]],
    ["a repeat", ["LOGO", "LOGO"]],
  ] as const)("can't have %s", (_name, selected) => {
    expect(priceOrder(null, [...selected], offers).ok).toBe(false);
  });

  it("offers branding only", () => {
    expect(offersFor(null, offers).map(({ key }) => key)).toEqual([
      "LOGO",
      "BUSINESS_CARD",
    ]);
  });
});

describe("hasRegistration", () => {
  it.each([
    [["CAC_BUSINESS_NAME"], true],
    [["LOGO", "CAC_LTD"], true],
    [["STARTER"], true],
    [["LOGO"], false],
    [["LOGO", "BUSINESS_CARD"], false],
  ])("%j: %s", (keys, expected) => {
    expect(hasRegistration(keys.map((key) => ({ key })))).toBe(expected);
  });
});

describe("defaultSelection", () => {
  it("preselects SCUML only when a category matched", () => {
    expect(defaultSelection("LTD", offers, true)).toEqual(["CAC_LTD", "SCUML"]);
    expect(defaultSelection("LTD", offers, false)).toEqual(["CAC_LTD"]);
    expect(defaultSelection("BUSINESS_NAME", offers, false)).toEqual([
      "CAC_BUSINESS_NAME",
    ]);
    expect(defaultSelection("LTD", without("SCUML"), true)).toEqual([
      "CAC_LTD",
    ]);
  });
});

describe("toggleService", () => {
  it("swaps registrations and drops what the bundle includes", () => {
    expect(
      toggleService(["CAC_BUSINESS_NAME", "LOGO", "SCUML"], "STARTER"),
    ).toEqual(["STARTER", "SCUML"]);
    expect(toggleService(["STARTER", "SCUML"], "CAC_BUSINESS_NAME")).toEqual([
      "CAC_BUSINESS_NAME",
      "SCUML",
    ]);
  });

  it("never removes the registration or re-adds a bundled service", () => {
    expect(toggleService(["CAC_LTD"], "CAC_LTD")).toEqual(["CAC_LTD"]);
    expect(toggleService(["STARTER"], "LOGO")).toEqual(["STARTER"]);
    expect(toggleService(["CAC_LTD", "LOGO"], "LOGO")).toEqual(["CAC_LTD"]);
  });
});

describe("canOrder", () => {
  it("needs a registration on sale for the type", () => {
    expect(canOrder("LTD", offers)).toBe(true);
    expect(canOrder("LTD", without("CAC_LTD"))).toBe(false);
    expect(canOrder("TRUSTEE", offers)).toBe(false);
  });
});

describe("formatOrderNumber", () => {
  it("pads to four digits and keeps growing", () => {
    expect(formatOrderNumber(1)).toBe("GL-0001");
    expect(formatOrderNumber(12345)).toBe("GL-12345");
  });
});
