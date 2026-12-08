import { createHmac } from "node:crypto";

import { describe, expect, it, vi } from "vitest";

import { paystackMode } from "./config";
import { initializeTransaction } from "./initialize-transaction";
import { isPaystackSignatureValid } from "./signature";
import { isPaymentUnsuccessful } from "./verify-transaction";

const KEY = "sk_test_unit";
const sign = (body: string, key = KEY) =>
  createHmac("sha512", key).update(body).digest("hex");

describe("isPaystackSignatureValid", () => {
  const body = '{"event":"charge.success"}';

  it("accepts the raw body signed with our key", () => {
    expect(isPaystackSignatureValid(body, sign(body), KEY)).toBe(true);
  });

  it.each([
    ["missing", null],
    ["empty", ""],
    ["not hex", "zz"],
    ["cut short", sign(body).slice(0, 20)],
    ["from another key", sign(body, "sk_test_other")],
    ["for another body", sign(`${body} `)],
  ])("rejects a signature that is %s", (_name, signature) => {
    expect(isPaystackSignatureValid(body, signature, KEY)).toBe(false);
  });

  it("rejects everything when there is no key", () => {
    expect(isPaystackSignatureValid(body, sign(body, ""), "")).toBe(false);
  });
});

it("reads the mode from the key", () => {
  expect(paystackMode("sk_test_1")).toBe("test");
  expect(paystackMode("sk_live_1")).toBe("live");
  expect(paystackMode("pk_test_1")).toBe("off");
  expect(paystackMode("")).toBe("off");
});

describe("initializeTransaction", () => {
  const payment = {
    email: "ada@example.com",
    amountKobo: 3_500_000,
    reference: "gl-1",
    callbackUrl: "https://growlinkz.test/start/order/success",
    cancelUrl: "https://growlinkz.test/start/order/success?reference=gl-1",
    orderNumber: "GL-0001",
  };

  it("sends the amount in kobo and returns the checkout URL", async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () =>
      Response.json({
        status: true,
        data: { authorization_url: "https://checkout.paystack.com/abc" },
      }),
    );
    await expect(initializeTransaction(payment, KEY, fetchImpl)).resolves.toBe(
      "https://checkout.paystack.com/abc",
    );
    const init = fetchImpl.mock.calls[0][1];
    expect(JSON.parse(String(init?.body))).toMatchObject({
      amount: 3_500_000,
      currency: "NGN",
      reference: "gl-1",
      metadata: { cancel_action: payment.cancelUrl },
    });
  });

  it.each([
    ["an error status", Response.json({ status: false }, { status: 401 })],
    ["an unexpected body", Response.json({ status: true, data: {} })],
    ["something other than JSON", new Response("<html>")],
  ])("throws on %s without leaking the key", async (_name, response) => {
    const error = await initializeTransaction(
      payment,
      KEY,
      async () => response,
    ).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(Error);
    expect(String(error)).not.toContain(KEY);
  });
});

describe("isPaymentUnsuccessful", () => {
  const ask = (response: () => Response) =>
    isPaymentUnsuccessful("gl-1", KEY, async () => response());
  const withStatus = (status: string) =>
    ask(() => Response.json({ status: true, data: { status } }));

  it("is true only when Paystack says failed or abandoned", async () => {
    await expect(withStatus("failed")).resolves.toBe(true);
    await expect(withStatus("abandoned")).resolves.toBe(true);
    await expect(withStatus("success")).resolves.toBe(false);
    await expect(withStatus("pending")).resolves.toBe(false);
  });

  it("is false when Paystack can't tell us", async () => {
    await expect(
      ask(() => Response.json({ status: false }, { status: 404 })),
    ).resolves.toBe(false);
    await expect(ask(() => new Response("<html>"))).resolves.toBe(false);
    await expect(
      ask(() => {
        throw new Error("offline");
      }),
    ).resolves.toBe(false);
    await expect(isPaymentUnsuccessful("gl-1", "")).resolves.toBe(false);
  });
});
