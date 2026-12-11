import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  BUNDLE_TERMS,
  CARD_TERMS,
  LOGO_TERMS,
  ORDER_TERMS,
} from "@/config/order-terms";
import type { Order } from "@/generated/prisma/client";

import {
  buildAddOnEmail,
  buildOwnerNotice,
  buildReceipt,
  sendOrderEmail,
  type OrderEmailDeps,
} from "./order-email-logic";

const order = {
  id: "order_1",
  number: 7,
  customerName: "Ada <b>Obi</b>",
  customerEmail: "ada@example.com",
  customerPhone: "08031234567",
  firstName: "Sweetcrumb Bakes",
  backupName: "Crumbly Bakes",
  businessType: "BUSINESS_NAME",
  description: "We bake cakes",
  items: [
    { key: "CAC_BUSINESS_NAME", label: "CAC", priceKobo: 0 },
    { key: "SCUML", label: "SCUML filing", priceKobo: 2_500_000 },
  ],
  totalKobo: 2_500_000,
  receiptSentAt: null,
  ownerNotifiedAt: null,
  trackingToken: "tok_abc",
} as unknown as Order;

const LOGO = { key: "LOGO", label: "Logo", priceKobo: 2_500_000 };
const CARDS = {
  key: "BUSINESS_CARD",
  label: "Business card files",
  priceKobo: 2_500_000,
};

const send = vi.fn();
const update = vi.fn();
const deps = (found: Order | null, ownerEmails = ["owner@example.com"]) =>
  ({
    db: { order: { findUnique: async () => found, update } },
    now: () => new Date(0),
    from: "Growlinkz <hi@example.com>",
    ownerEmails,
    trackerUrl: (token: string) =>
      `https://growlinkz.test/start/track/${token}`,
    send,
  }) as unknown as OrderEmailDeps;

beforeEach(() => vi.resetAllMocks());

it("builds a receipt with the number, total, link and refund policy", () => {
  const email = buildReceipt(order, "https://growlinkz.test/o/1");
  expect(email.subject).toBe("Receipt for order GL-0007");
  expect(email.text).toContain("Total paid: ₦25,000");
  expect(email.text).toContain("https://growlinkz.test/o/1");
  expect(email.text).toContain(ORDER_TERMS.refundPolicy);
  expect(email.html).toContain("Ada &lt;b&gt;Obi&lt;/b&gt;");
});

it.each([
  ["a logo", [LOGO], LOGO_TERMS],
  ["cards", [CARDS], CARD_TERMS],
])("says nothing about CAC on an order of %s alone", (_name, items, terms) => {
  const branding = {
    ...order,
    backupName: null,
    businessType: null,
    description: "",
    items,
  };
  const receipt = buildReceipt(branding, "https://growlinkz.test/o/1");
  expect(receipt.text).toContain("Business name: Sweetcrumb Bakes");
  expect(receipt.text).toContain(`${items[0].label}: ₦25,000`);
  expect(receipt.text).toContain(terms.refundPolicy);
  const notice = buildOwnerNotice(branding);
  expect(notice.text).toContain("Phone: 08031234567");
  for (const { text } of [receipt, notice]) {
    expect(text).not.toMatch(/CAC|backup|documents|business type|null|do:/i);
  }
});

it("names each refund policy when an order has several", () => {
  const starter = { key: "STARTER", label: "Starter", priceKobo: 1 };
  const { text } = buildReceipt(
    { ...order, items: [starter] },
    "https://growlinkz.test/o/1",
  );
  for (const { title, refundPolicy } of [
    BUNDLE_TERMS,
    ORDER_TERMS,
    LOGO_TERMS,
    CARD_TERMS,
  ])
    expect(text).toContain(`Refund policy (${title}): ${refundPolicy}`);
});

describe("sendOrderEmail", () => {
  it("sends the receipt to the customer and the notice to the owners", async () => {
    await sendOrderEmail(deps(order), "order_1", "receipt");
    await sendOrderEmail(deps(order), "order_1", "owner");
    expect(send.mock.calls.map(([email]) => email.to)).toEqual([
      ["ada@example.com"],
      ["owner@example.com"],
    ]);
    // The receipt carries the private tracker link, not the order id.
    expect(send.mock.calls[0][0].text).toContain(
      "https://growlinkz.test/start/track/tok_abc",
    );
    expect(send.mock.calls[1][0].text).not.toContain("tok_abc");
    expect(update).toHaveBeenCalledTimes(2);
  });

  it("doesn't send twice", async () => {
    const sent = { ...order, receiptSentAt: new Date() };
    await expect(
      sendOrderEmail(deps(sent), "order_1", "receipt"),
    ).resolves.toBe("already-sent");
    expect(send).not.toHaveBeenCalled();
  });

  it("fails, so it is retried, if sending fails or no owner is set", async () => {
    await expect(
      sendOrderEmail(deps(order, []), "order_1", "owner"),
    ).rejects.toThrow("OWNER_EMAILS");
    send.mockRejectedValue(new Error("down"));
    await expect(
      sendOrderEmail(deps(order), "order_1", "receipt"),
    ).rejects.toThrow("down");
    expect(update).not.toHaveBeenCalled();
  });
});

it("emails the customer and owner about a logo added later", () => {
  const payment = {
    amountKobo: 3_000_000,
    addOn: {
      items: [{ key: "LOGO", label: "Logo", priceKobo: 3_000_000 }],
      termsVersion: LOGO_TERMS.version,
      termsAcceptedAt: "2026-12-10T12:00:00.000Z",
    },
    order,
  };
  const receipt = buildAddOnEmail(payment, "receipt", "https://g.test/t");
  expect(receipt.subject).toBe("Receipt: added to order GL-0007");
  expect(receipt.text).toContain("Paid now: ₦30,000");
  expect(receipt.text).toContain(LOGO_TERMS.refundPolicy);
  expect(receipt.text).toContain("https://g.test/t");
  expect(receipt.html).toContain("Ada &lt;b&gt;Obi&lt;/b&gt;");
  // The private link is the customer's only.
  expect(
    buildAddOnEmail(payment, "owner", "https://g.test/t").text,
  ).not.toContain("https://g.test/t");
});
