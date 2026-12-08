import { afterEach, beforeEach, expect, it, vi } from "vitest";

import type { PaymentState } from "@/lib/payment-state";

import { pollPaymentState } from "./poll-payment-state";

const check = vi.fn<() => Promise<PaymentState | null>>();

beforeEach(() => {
  vi.useFakeTimers();
  check.mockReset().mockResolvedValue("confirming");
});
afterEach(() => vi.useRealTimers());

const poll = (signal = new AbortController().signal) =>
  pollPaymentState(check, signal);

it("stops as soon as the order is paid", async () => {
  check
    .mockResolvedValueOnce("confirming")
    .mockResolvedValueOnce(null) // one failed request doesn't end it
    .mockResolvedValueOnce("paid");
  const result = poll();
  await vi.advanceTimersByTimeAsync(6_000);
  await expect(result).resolves.toBe("paid");
  await vi.advanceTimersByTimeAsync(120_000);
  expect(check).toHaveBeenCalledTimes(3);
});

it("stops when the payment failed", async () => {
  check.mockResolvedValue("failed");
  const result = poll();
  await vi.advanceTimersByTimeAsync(2_000);
  await expect(result).resolves.toBe("failed");
  expect(check).toHaveBeenCalledOnce();
});

it("gives up after 60 seconds", async () => {
  const result = poll();
  await vi.advanceTimersByTimeAsync(60_000);
  await expect(result).resolves.toBe("confirming");
  await vi.advanceTimersByTimeAsync(60_000);
  expect(check).toHaveBeenCalledTimes(30);
});

it("stops when the page is left", async () => {
  const controller = new AbortController();
  const result = poll(controller.signal);
  await vi.advanceTimersByTimeAsync(2_000);
  controller.abort();
  await vi.advanceTimersByTimeAsync(10_000);
  await expect(result).resolves.toBeNull();
  expect(check).toHaveBeenCalledOnce();
});
