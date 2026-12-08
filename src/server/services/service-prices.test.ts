import { beforeEach, expect, it, vi } from "vitest";

const { db, tx } = vi.hoisted(() => {
  const tx = {
    servicePrice: { findUnique: vi.fn(), update: vi.fn() },
    auditLog: { create: vi.fn() },
  };
  return {
    tx,
    db: { $transaction: (run: (t: typeof tx) => unknown) => run(tx) },
  };
});
vi.mock("server-only", () => ({}));
vi.mock("@/server/db", () => ({ db }));

import { servicePriceSchema } from "@/lib/validation/service-price";

import { updateServicePrice } from "./service-prices";

const form = {
  key: "SCUML",
  label: "SCUML filing",
  priceKobo: "₦30,000",
  active: true,
  sortOrder: "4",
};

beforeEach(() => vi.resetAllMocks());

it("saves the price and records who changed what", async () => {
  const before = {
    label: "SCUML filing",
    priceKobo: 2_500_000,
    active: true,
    sortOrder: 4,
  };
  tx.servicePrice.findUnique.mockResolvedValue(before);
  await updateServicePrice(servicePriceSchema.parse(form), "user_1");

  const after = { ...before, priceKobo: 3_000_000 };
  expect(tx.servicePrice.update).toHaveBeenCalledWith({
    where: { key: "SCUML" },
    data: { ...after, updatedByUserId: "user_1" },
  });
  expect(tx.auditLog.create).toHaveBeenCalledWith({
    data: {
      actorUserId: "user_1",
      action: "service-price.updated",
      detail: { key: "SCUML", before, after },
    },
  });
});

it.each(["", "0", "-5", "abc", "99", "2,000,001"])(
  "rejects the price %j",
  (priceKobo) => {
    expect(servicePriceSchema.safeParse({ ...form, priceKobo }).success).toBe(
      false,
    );
  },
);
