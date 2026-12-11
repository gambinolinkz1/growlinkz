import { describe, expect, it } from "vitest";

import { requiredDocuments, sniffUploadType } from "./order-documents";

describe("requiredDocuments", () => {
  it("asks a business name for ID, photo and signature", () => {
    expect(requiredDocuments("BUSINESS_NAME", ["CAC_BUSINESS_NAME"])).toEqual([
      "GOVERNMENT_ID",
      "PASSPORT_PHOTO",
      "SIGNATURE",
    ]);
  });

  it("adds proof of address for a company or a SCUML filing", () => {
    expect(requiredDocuments("LTD", ["CAC_LTD"])).toContain("PROOF_OF_ADDRESS");
    expect(
      requiredDocuments("BUSINESS_NAME", ["CAC_BUSINESS_NAME", "SCUML"]),
    ).toContain("PROOF_OF_ADDRESS");
  });
});

it("asks for nothing when nothing is registered", () => {
  expect(requiredDocuments(null, ["LOGO"])).toEqual([]);
  expect(requiredDocuments(null, ["BUSINESS_CARD"])).toEqual([]);
});

describe("sniffUploadType", () => {
  it("recognises JPG, PNG and PDF by their first bytes", () => {
    expect(sniffUploadType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe(
      "image/jpeg",
    );
    expect(
      sniffUploadType(
        new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      ),
    ).toBe("image/png");
    expect(sniffUploadType(new TextEncoder().encode("%PDF-1.7"))).toBe(
      "application/pdf",
    );
  });

  it("rejects anything else, whatever it is called", () => {
    expect(sniffUploadType(new TextEncoder().encode("<html>"))).toBeNull();
    expect(sniffUploadType(new Uint8Array([0x4d, 0x5a]))).toBeNull();
    expect(sniffUploadType(new Uint8Array([]))).toBeNull();
  });
});
