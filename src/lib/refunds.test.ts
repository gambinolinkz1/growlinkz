import { describe, expect, it } from "vitest";

import { refundsFor, type RefundOrder } from "./refunds";

const parts = [
  { key: "CAC_BUSINESS_NAME", label: "Registration", priceKobo: 3_088_200 },
  { key: "LOGO", label: "Logo", priceKobo: 2_647_100 },
  { key: "BUSINESS_CARD", label: "Cards", priceKobo: 1_764_700 },
];
const starter = { key: "STARTER", label: "Starter", priceKobo: 7_500_000 };
const order: RefundOrder = {
  status: "NAME_FILED",
  items: [{ ...starter, parts }],
  paid: true,
  firstName: "Crestgate Homes",
  backupName: "Keystone Homes",
  firstNameDecision: null,
  backupNameDecision: null,
  logoReady: false,
  cardReady: false,
};
const REJECTED = {
  firstNameDecision: "REJECTED",
  backupNameDecision: "REJECTED",
} as const;
const amounts = (changes: Partial<RefundOrder>) =>
  refundsFor({ ...order, ...changes })?.map((r) => r.refundableKobo);

describe("refundsFor", () => {
  it.each([
    ["names with CAC, no files", {}, [0, 2_647_100, 1_764_700]],
    [
      "both names rejected, no files",
      REJECTED,
      [3_088_200, 2_647_100, 1_764_700],
    ],
    [
      "both names rejected, logo ready",
      { ...REJECTED, logoReady: true },
      [3_088_200, 0, 1_764_700],
    ],
    [
      "one name rejected, all files ready",
      { firstNameDecision: "REJECTED", logoReady: true, cardReady: true },
      [0, 0, 0],
    ],
    [
      "backup approved",
      { firstNameDecision: "REJECTED", backupNameDecision: "APPROVED" },
      [0, 2_647_100, 1_764_700],
    ],
    [
      "a new name filed after both were rejected",
      { ...REJECTED, status: "REGISTRATION_FILED" },
      [0, 2_647_100, 1_764_700],
    ],
    [
      "cancelled after paying",
      { status: "CANCELLED" },
      [0, 2_647_100, 1_764_700],
    ],
  ] satisfies [string, Partial<RefundOrder>, number[]][])(
    "bundle: %s",
    (_name, changes, expected) => {
      expect(amounts(changes)).toEqual(expected);
    },
  );

  it("says that CAC charges still come off the registration", () => {
    const [registration, logo] = refundsFor({ ...order, ...REJECTED })!;
    expect(registration).toMatchObject({ upTo: true });
    expect(registration.note).toContain("CAC charges");
    expect(logo.upTo).toBe(false);
  });

  it("doesn't guess for a bundle sold before splits were saved", () => {
    expect(refundsFor({ ...order, items: [starter] })).toEqual([
      expect.objectContaining({ label: "Starter", refundableKobo: null }),
    ]);
  });

  it("treats SCUML like the registration", () => {
    const scuml = { key: "SCUML", label: "SCUML", priceKobo: 2_500_000 };
    expect(amounts({ items: [scuml] })).toEqual([0]);
    expect(amounts({ items: [scuml], ...REJECTED })).toEqual([2_500_000]);
  });

  it("is empty-handed when unpaid or already refunded", () => {
    expect(amounts({ paid: false })).toBeUndefined();
    expect(amounts({ status: "REFUNDED" })).toBeUndefined();
  });
});
