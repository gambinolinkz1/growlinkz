import { createHmac } from "node:crypto";

import { beforeEach, describe, expect, it, vi } from "vitest";

import type { PrismaClient } from "@/generated/prisma/client";
import { isPaystackSignatureValid } from "@/server/integrations/paystack/signature";

import { handlePaystackWebhook, recordCharge } from "./paystack-webhook-logic";

const KEY = "sk_test_unit";
const NOW = new Date("2026-12-08T12:00:00Z");

type Row = { status: string; raw?: unknown; paidAt?: Date };
let payment: Row & { id: string; orderId: string; amountKobo: number };
let order: { status: string; totalKobo: number };

/** One payment and its order in memory, honouring the status conditions. */
const tx = {
  payment: {
    findUnique: async ({ where }: { where: { reference: string } }) =>
      where.reference === "gl-1"
        ? { ...payment, order: { totalKobo: order.totalKobo } }
        : null,
    updateMany: async ({ data }: { data: Row }) => {
      if (payment.status === "PAID") return { count: 0 };
      Object.assign(payment, data);
      return { count: 1 };
    },
  },
  order: {
    updateMany: async ({ data }: { data: { status: string } }) => {
      if (order.status !== "PENDING_PAYMENT") return { count: 0 };
      Object.assign(order, data);
      return { count: 1 };
    },
  },
};
const db = {
  $transaction: (run: (client: typeof tx) => unknown) => run(tx),
} as unknown as Pick<PrismaClient, "$transaction">;

const emitPaid = vi.fn<(orderId: string) => Promise<void>>();
const alert = vi.fn();

function deliver(
  data: object = {},
  { event = "charge.success", key = KEY } = {},
) {
  const body = JSON.stringify({
    event,
    data: {
      status: "success",
      reference: "gl-1",
      amount: 6_000_000,
      currency: "NGN",
      paid_at: "2026-12-08T11:59:00.000Z",
      authorization: { authorization_code: "AUTH_secret" },
      ...data,
    },
  });
  return handlePaystackWebhook(
    {
      secretKey: KEY,
      verify: isPaystackSignatureValid,
      record: (charge) => recordCharge(db, charge, NOW),
      emitPaid,
      alert,
    },
    body,
    createHmac("sha512", key).update(body).digest("hex"),
  );
}

beforeEach(() => {
  vi.resetAllMocks();
  payment = {
    id: "pay_1",
    orderId: "order_1",
    amountKobo: 6_000_000,
    status: "PENDING",
  };
  order = { status: "PENDING_PAYMENT", totalKobo: 6_000_000 };
});

describe("Paystack webhook", () => {
  it("marks the payment and order paid, and emits order/paid", async () => {
    await expect(deliver()).resolves.toBe(200);
    expect(payment).toMatchObject({
      status: "PAID",
      paidAt: new Date("2026-12-08T11:59:00Z"),
    });
    expect(order.status).toBe("PAID");
    expect(emitPaid).toHaveBeenCalledExactlyOnceWith("order_1", undefined);
  });

  it("checks a logo-only order against its own, smaller total", async () => {
    payment.amountKobo = order.totalKobo = 3_000_000;
    await deliver({ amount: 6_000_000 });
    expect(payment.status).toBe("MISMATCH");
    expect(order.status).toBe("PENDING_PAYMENT");
    payment.status = "PENDING";
    await deliver({ amount: 3_000_000 });
    expect(payment.status).toBe("PAID");
    expect(order.status).toBe("PAID");
  });

  it("never stores the reusable card token", async () => {
    await deliver();
    expect(JSON.stringify(payment.raw)).toContain("gl-1");
    expect(JSON.stringify(payment.raw)).not.toContain("AUTH_secret");
  });

  it("changes nothing when signed with the wrong key", async () => {
    await expect(deliver({}, { key: "sk_test_other" })).resolves.toBe(401);
    expect(payment.status).toBe("PENDING");
    expect(emitPaid).not.toHaveBeenCalled();
  });

  it("leaves a repeat alone, even once work has started", async () => {
    await deliver();
    order.status = "LAWYER_REVIEWING";
    const saved = structuredClone(payment);
    await expect(
      deliver({ paid_at: "2026-12-09T00:00:00.000Z" }),
    ).resolves.toBe(200);
    expect(payment).toEqual(saved);
    expect(order.status).toBe("LAWYER_REVIEWING");
  });

  it("queues the emails on the retry if the first try couldn't", async () => {
    emitPaid.mockRejectedValueOnce(new Error("Inngest is down"));
    await expect(deliver()).rejects.toThrow("Inngest is down");
    await expect(deliver()).resolves.toBe(200);
    expect(emitPaid).toHaveBeenCalledTimes(2);
  });

  it.each([
    ["too little", { amount: 100 }],
    ["too much", { amount: 6_000_001 }],
    ["another currency", { currency: "USD" }],
  ])("doesn't mark the order paid for %s", async (_name, data) => {
    await expect(deliver(data)).resolves.toBe(200);
    expect(payment.status).toBe("MISMATCH");
    expect(order.status).toBe("PENDING_PAYMENT");
    expect(emitPaid).not.toHaveBeenCalled();
    expect(alert).toHaveBeenCalledOnce();
  });

  it("compares with the order total, not only the payment", async () => {
    order.totalKobo = 7_000_000;
    await deliver();
    expect(payment.status).toBe("MISMATCH");
    expect(order.status).toBe("PENDING_PAYMENT");
  });

  it("alerts when money arrives for a cancelled order", async () => {
    order.status = "CANCELLED";
    await deliver();
    expect(payment.status).toBe("PAID");
    expect(order.status).toBe("CANCELLED");
    expect(emitPaid).not.toHaveBeenCalled();
    expect(alert).toHaveBeenCalledOnce();
  });

  it("alerts on an unknown reference and ignores other events", async () => {
    await expect(deliver({ reference: "other" })).resolves.toBe(200);
    expect(alert).toHaveBeenCalledOnce();
    await expect(deliver({}, { event: "transfer.success" })).resolves.toBe(200);
    await expect(deliver({ status: "failed" })).resolves.toBe(200);
    expect(payment.status).toBe("PENDING");
    expect(alert).toHaveBeenCalledOnce();
  });
});
