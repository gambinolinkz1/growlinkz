import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  sendStatusEmail,
  sendTrackerLinkEmail,
  type UpdateEmailDeps,
} from "./order-update-email-logic";

const order = {
  id: "order_1",
  number: 12,
  customerName: "Ada Obi",
  customerEmail: "ada@example.com",
  trackingToken: "tok_abc",
  items: [{ key: "CAC_BUSINESS_NAME", label: "CAC", priceKobo: 1 }],
};
const update = (overrides = {}) => ({
  id: "upd_1",
  status: "NAME_REJECTED",
  message:
    "CAC didn’t accept Crestgate Homes. We’re moving to your backup name.",
  public: true,
  emailedAt: null,
  order,
  ...overrides,
});

const send = vi.fn();
const findUpdate = vi.fn();
const markSent = vi.fn();
const deps = {
  db: {
    orderUpdate: { findUnique: findUpdate, update: markSent },
    order: { findUnique: async () => order },
  },
  now: () => new Date(0),
  from: "Growlinkz <hi@example.com>",
  trackerUrl: (token: string) => `https://growlinkz.test/start/track/${token}`,
  send,
} as unknown as UpdateEmailDeps;

beforeEach(() => vi.resetAllMocks());

describe("sendStatusEmail", () => {
  it("emails the customer the new status, the public message and the tracker link", async () => {
    findUpdate.mockResolvedValue(update());
    await expect(sendStatusEmail(deps, "upd_1")).resolves.toBe("sent");
    const email = send.mock.calls[0][0];
    expect(email.to).toEqual(["ada@example.com"]);
    expect(email.subject).toBe("Order GL-0012: Name rejected");
    expect(email.text).toContain("moving to your backup name");
    expect(email.text).toContain("https://growlinkz.test/start/track/tok_abc");
    expect(email.idempotencyKey).toBe("order-status/upd_1");
    expect(markSent).toHaveBeenCalledWith({
      where: { id: "upd_1" },
      data: { emailedAt: new Date(0) },
    });
  });

  it("tells a logo-only customer their files are ready", async () => {
    findUpdate.mockResolvedValue(
      update({
        status: "COMPLETED",
        message: "Your logo files are ready to download.",
        order: {
          ...order,
          items: [{ key: "LOGO", label: "Logo", priceKobo: 1 }],
        },
      }),
    );
    await sendStatusEmail(deps, "upd_1");
    const email = send.mock.calls[0][0];
    expect(email.subject).toBe("Order GL-0012: Files ready");
    expect(email.text).toContain("ready to download");
  });

  it("never sends an internal note", async () => {
    findUpdate.mockResolvedValue(
      update({ public: false, message: "Customer was rude" }),
    );
    await expect(sendStatusEmail(deps, "upd_1")).resolves.toBe("not-public");
    expect(send).not.toHaveBeenCalled();
  });

  it("sends once", async () => {
    findUpdate.mockResolvedValue(update({ emailedAt: new Date() }));
    await expect(sendStatusEmail(deps, "upd_1")).resolves.toBe("already-sent");
    expect(send).not.toHaveBeenCalled();
  });

  it("fails without marking sent, so Inngest retries", async () => {
    findUpdate.mockResolvedValue(update());
    send.mockRejectedValue(new Error("down"));
    await expect(sendStatusEmail(deps, "upd_1")).rejects.toThrow("down");
    expect(markSent).not.toHaveBeenCalled();
  });
});

describe("sendTrackerLinkEmail", () => {
  it("sends the link to the address on the order", async () => {
    await sendTrackerLinkEmail(deps, "order_1", "order_1-42");
    const email = send.mock.calls[0][0];
    expect(email.to).toEqual(["ada@example.com"]);
    expect(email.text).toContain("https://growlinkz.test/start/track/tok_abc");
    expect(email.idempotencyKey).toBe("tracker-link/order_1-42");
  });
});
