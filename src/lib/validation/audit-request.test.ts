import { describe, expect, it } from "vitest";

import { auditRequestSchema, normalizeWhatsapp } from "./audit-request";

describe("normalizeWhatsapp", () => {
  it.each([
    ["0803 123 4567", "+2348031234567"],
    ["+234 803 123 4567", "+2348031234567"],
    ["2348031234567", "+2348031234567"],
    ["(0803) 123-4567", "+2348031234567"],
    ["+44 7700 900123", "+447700900123"],
  ])("normalizes %s", (raw, expected) => {
    expect(normalizeWhatsapp(raw)).toBe(expected);
  });

  it.each(["", "+234", "080312", "hello", "8031234567", "+234 803 123 45678"])(
    "rejects %j",
    (raw) => {
      expect(normalizeWhatsapp(raw)).toBeNull();
    },
  );
});

describe("auditRequestSchema", () => {
  it("trims and normalizes valid input", () => {
    expect(
      auditRequestSchema.parse({
        business: "  @verityhomes ",
        whatsapp: "0803 123 4567",
      }),
    ).toEqual({ business: "@verityhomes", whatsapp: "+2348031234567" });
  });

  it("rejects short business names, control characters and bad numbers", () => {
    const result = auditRequestSchema.safeParse({
      business: "a",
      whatsapp: "nope",
    });
    expect(result.success).toBe(false);
    expect(
      auditRequestSchema.safeParse({
        business: "Shop\nBcc: x@y.com",
        whatsapp: "08031234567",
      }).success,
    ).toBe(false);
  });
});
