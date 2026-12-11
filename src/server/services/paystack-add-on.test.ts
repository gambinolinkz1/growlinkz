import { beforeEach, describe, expect, it, vi } from "vitest";

import type { PrismaClient } from "@/generated/prisma/client";

import { recordCharge } from "./paystack-webhook-logic";

const NOW = new Date("2026-12-10T12:00:00Z");
const CAC = { key: "CAC_LTD", label: "CAC", priceKobo: 5_000_000 };
const LOGO = { key: "LOGO", label: "Logo", priceKobo: 3_000_000 };

let payment: Record<string, unknown>;
let order: {
  status: string;
  items: unknown[];
  totalKobo: number;
  termsVersion: string;
};
const addUpdate = vi.fn();

const tx = {
  payment: {
    findUnique: async () => ({
      ...payment,
      order: { totalKobo: order.totalKobo },
    }),
    updateMany: async ({ data }: { data: object }) => {
      if (payment.status === "PAID") return { count: 0 };
      Object.assign(payment, data);
      return { count: 1 };
    },
  },
  order: {
    findUniqueOrThrow: async () => structuredClone(order),
    updateMany: async ({ data }: { data: object }) => {
      Object.assign(order, data);
      return { count: 1 };
    },
  },
  orderUpdate: { create: addUpdate },
};
const db = {
  $transaction: (run: (client: typeof tx) => unknown) => run(tx),
} as unknown as Pick<PrismaClient, "$transaction">;

const pay = (data: object = {}) =>
  recordCharge(
    db,
    {
      event: "charge.success",
      data: {
        status: "success",
        reference: "gl-2",
        amount: 3_000_000,
        currency: "NGN",
        ...data,
      },
    } as Parameters<typeof recordCharge>[1],
    NOW,
  );

beforeEach(() => {
  vi.resetAllMocks();
  payment = {
    id: "pay_2",
    orderId: "o1",
    status: "PENDING",
    amountKobo: 3_000_000,
    addOn: {
      items: [LOGO],
      termsVersion: "logo-1",
      termsAcceptedAt: NOW.toISOString(),
    },
  };
  order = {
    status: "LAWYER_REVIEWING",
    items: [CAC],
    totalKobo: 5_000_000,
    termsVersion: "2026-12-08",
  };
});

describe("paying for a logo added to an order", () => {
  it("puts the logo on the order and leaves its status alone", async () => {
    await expect(pay()).resolves.toEqual({
      result: "paid",
      orderId: "o1",
      addOnPaymentId: "pay_2",
    });
    expect(order).toEqual({
      status: "LAWYER_REVIEWING",
      items: [CAC, LOGO],
      totalKobo: 8_000_000,
      // Both sets they accepted: at the order, and for the logo.
      termsVersion: "2026-12-08+logo-1",
    });
  });

  it("keeps the split of a bundle that is already on the order", async () => {
    const bundle = {
      key: "STARTER",
      label: "Starter",
      priceKobo: 5_000_000,
      parts: [{ key: "LOGO", label: "Logo", priceKobo: 5_000_000 }],
    };
    const scuml = { key: "SCUML", label: "SCUML", priceKobo: 3_000_000 };
    order.items = [bundle];
    payment.addOn = { ...(payment.addOn as object), items: [scuml] };
    await pay();
    expect(order.items).toEqual([bundle, scuml]);
  });

  it("adds it once, however often Paystack repeats itself", async () => {
    await pay();
    await expect(pay()).resolves.toMatchObject({ result: "already-paid" });
    expect(order.items).toHaveLength(2);
    expect(addUpdate).toHaveBeenCalledOnce();
  });

  it.each([
    ["the wrong amount", { amount: 1 }, {}],
    ["another currency", { currency: "USD" }, {}],
    ["a refunded order", {}, { status: "REFUNDED" }],
    ["a logo already bought in another tab", {}, { items: [CAC, LOGO] }],
  ])("flags %s for a person instead", async (_name, data, changes) => {
    Object.assign(order, changes);
    const before = structuredClone(order);
    await expect(pay(data)).resolves.toMatchObject({ result: "mismatch" });
    expect(payment.status).toBe("MISMATCH");
    expect(order).toEqual(before);
  });
});
