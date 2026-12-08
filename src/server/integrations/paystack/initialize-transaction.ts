import { z } from "zod";

import { IntegrationError } from "@/server/errors";

const URL_INITIALIZE = "https://api.paystack.co/transaction/initialize";
const TIMEOUT_MS = 10_000;

const responseSchema = z.object({
  status: z.literal(true),
  data: z.object({ authorization_url: z.url({ protocol: /^https$/ }) }),
});

/**
 * Starts a payment and returns Paystack's checkout page. Not retried: a
 * reference can be used once, so the customer presses Pay again instead.
 */
export async function initializeTransaction(
  payment: {
    email: string;
    amountKobo: number;
    reference: string;
    callbackUrl: string;
    /** Where Paystack's own Cancel button goes. */
    cancelUrl: string;
    orderNumber: string;
  },
  secretKey = process.env.PAYSTACK_SECRET_KEY,
  fetchImpl: typeof fetch = fetch,
): Promise<string> {
  if (!secretKey) {
    throw new IntegrationError("paystack", "PAYSTACK_SECRET_KEY is not set");
  }
  let response: Response;
  try {
    response = await fetchImpl(URL_INITIALIZE, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secretKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: payment.email,
        amount: payment.amountKobo,
        currency: "NGN",
        reference: payment.reference,
        callback_url: payment.callbackUrl,
        metadata: {
          orderNumber: payment.orderNumber,
          cancel_action: payment.cancelUrl,
        },
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    throw new IntegrationError(
      "paystack",
      `Request failed: ${error instanceof Error ? error.name : "unknown"}`,
    );
  }
  const body = responseSchema.safeParse(
    await response.json().catch(() => null),
  );
  if (!response.ok || !body.success) {
    throw new IntegrationError(
      "paystack",
      `Paystack responded ${response.status}`,
      response.status,
    );
  }
  return body.data.data.authorization_url;
}
