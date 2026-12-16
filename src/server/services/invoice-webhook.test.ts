import { createHmac } from "node:crypto";

import { beforeEach, describe, expect, it, vi } from "vitest";

const { tx, send, captureMessage } = vi.hoisted(() => ({
  tx: {
    invoicePayment: { findUnique: vi.fn(), updateMany: vi.fn() },
    invoice: { updateMany: vi.fn() },
    payment: { findUnique: vi.fn() },
  },
  send: vi.fn(),
  captureMessage: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/server/db", () => ({
  db: { $transaction: (run: (t: typeof tx) => unknown) => run(tx) },
}));
vi.mock("@/inngest/client", () => ({ inngest: { send } }));
vi.mock("@sentry/nextjs", () => ({
  captureMessage,
  captureException: vi.fn(),
}));

import { POST } from "@/app/api/paystack/webhook/route";

const KEY = "sk_test_unit";
const REFERENCE = "glinv-1";

function deliver(data: Record<string, unknown> = {}, key = KEY) {
  const body = JSON.stringify({
    event: "charge.success",
    data: {
      status: "success",
      reference: REFERENCE,
      amount: 30_000_000,
      currency: "NGN",
      paid_at: "2026-12-16T09:00:00.000Z",
      authorization: { authorization_code: "AUTH_reusable" },
      ...data,
    },
  });
  return POST(
    new Request("https://growlinkz.test/api/paystack/webhook", {
      method: "POST",
      headers: {
        "x-paystack-signature": createHmac("sha512", key)
          .update(body)
          .digest("hex"),
      },
      body,
    }),
  );
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("PAYSTACK_SECRET_KEY", KEY);
  tx.invoicePayment.findUnique.mockResolvedValue({
    id: "payment_1",
    invoiceId: "invoice_1",
    amountKobo: 30_000_000,
    invoice: { amountKobo: 30_000_000 },
  });
  tx.invoicePayment.updateMany.mockResolvedValue({ count: 1 });
  tx.invoice.updateMany.mockResolvedValue({ count: 1 });
  return () => vi.unstubAllEnvs();
});

describe("Paystack webhook for an invoice", () => {
  it("marks a due invoice paid, without keeping the card token", async () => {
    expect((await deliver()).status).toBe(200);
    const paidAt = new Date("2026-12-16T09:00:00.000Z");
    expect(tx.invoice.updateMany).toHaveBeenCalledWith({
      where: { id: "invoice_1", status: "DUE" },
      data: { status: "PAID", paidAt },
    });
    const { data } = tx.invoicePayment.updateMany.mock.calls[0][0];
    expect(data).toMatchObject({ status: "PAID", paidAt });
    expect(JSON.stringify(data)).not.toContain("AUTH_reusable");
    expect(captureMessage).not.toHaveBeenCalled();
    // No setup order is involved: no order emails.
    expect(tx.payment.findUnique).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
  });

  it("changes nothing without a valid signature", async () => {
    expect((await deliver({}, "sk_test_other")).status).toBe(401);
    expect(tx.invoicePayment.findUnique).not.toHaveBeenCalled();
  });

  it.each([
    ["another amount", { amount: 100 }],
    ["another currency", { currency: "USD" }],
  ])("doesn't accept %s, and alerts us", async (_name, data) => {
    expect((await deliver(data)).status).toBe(200);
    expect(tx.invoice.updateMany).not.toHaveBeenCalled();
    expect(tx.invoicePayment.updateMany.mock.calls[0][0].data.status).toBe(
      "MISMATCH",
    );
    expect(captureMessage).toHaveBeenCalledOnce();
  });

  it("does nothing more when Paystack repeats itself", async () => {
    tx.invoicePayment.updateMany.mockResolvedValue({ count: 0 });
    expect((await deliver()).status).toBe(200);
    expect(tx.invoice.updateMany).not.toHaveBeenCalled();
    expect(captureMessage).not.toHaveBeenCalled();
  });

  it("alerts us about money for a paid or cancelled invoice", async () => {
    tx.invoice.updateMany.mockResolvedValue({ count: 0 });
    expect((await deliver()).status).toBe(200);
    expect(captureMessage).toHaveBeenCalledWith(
      "Payment for an invoice not awaiting one",
      expect.objectContaining({ extra: { recordId: "invoice_1" } }),
    );
  });

  it("alerts us about a reference it doesn't know", async () => {
    tx.invoicePayment.findUnique.mockResolvedValue(null);
    expect((await deliver()).status).toBe(200);
    expect(captureMessage).toHaveBeenCalledOnce();
  });

  it("asks Paystack to try again when saving fails", async () => {
    tx.invoicePayment.findUnique.mockRejectedValue(new Error("db down"));
    expect((await deliver()).status).toBe(500);
  });
});
