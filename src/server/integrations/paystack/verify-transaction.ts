import { z } from "zod";

const TIMEOUT_MS = 4_000;

const responseSchema = z.object({
  status: z.literal(true),
  data: z.object({ status: z.string() }),
});

/**
 * Whether Paystack says the customer didn't complete this payment. False when
 * unsure (in progress, unknown status, Paystack down), so we never ask
 * someone who may have paid to pay again. Never used to mark an order paid.
 */
export async function isPaymentUnsuccessful(
  reference: string,
  secretKey = process.env.PAYSTACK_SECRET_KEY,
  fetchImpl: typeof fetch = fetch,
): Promise<boolean> {
  if (!secretKey) return false;
  try {
    const response = await fetchImpl(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
      {
        headers: { Authorization: `Bearer ${secretKey}` },
        cache: "no-store",
        signal: AbortSignal.timeout(TIMEOUT_MS),
      },
    );
    if (!response.ok) return false;
    const { data } = responseSchema.parse(await response.json());
    return data.status === "failed" || data.status === "abandoned";
  } catch {
    return false;
  }
}
