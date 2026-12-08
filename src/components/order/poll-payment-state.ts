import { paymentStateSchema, type PaymentState } from "@/lib/payment-state";

export const POLL_EVERY_MS = 2_000;
export const POLL_FOR_MS = 60_000;

/** Null when the check itself failed; the next one may work. */
export async function fetchPaymentState(
  reference: string,
  signal: AbortSignal,
): Promise<PaymentState | null> {
  try {
    const response = await fetch(
      `/api/orders/payment-state?reference=${encodeURIComponent(reference)}`,
      { signal: AbortSignal.any([signal, AbortSignal.timeout(8_000)]) },
    );
    const body: { state?: unknown } = await response.json();
    return paymentStateSchema.safeParse(body.state).data ?? null;
  } catch {
    return null;
  }
}

/**
 * Checks every 2s until the payment is settled. Resolves to "confirming" if
 * it still isn't after 60s, or null if aborted.
 */
export async function pollPaymentState(
  check: () => Promise<PaymentState | null>,
  signal: AbortSignal,
): Promise<PaymentState | null> {
  const deadline = Date.now() + POLL_FOR_MS;
  while (Date.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, POLL_EVERY_MS));
    if (signal.aborted) return null;
    const state = await check();
    if (signal.aborted) return null;
    if (state && state !== "confirming") return state;
  }
  return "confirming";
}
