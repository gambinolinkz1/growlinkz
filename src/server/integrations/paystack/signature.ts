import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Paystack signs the raw request body with our secret key (HMAC-SHA512, hex,
 * in x-paystack-signature). Check the bytes received, never re-encoded JSON.
 */
export function isPaystackSignatureValid(
  rawBody: string,
  signature: string | null,
  secretKey: string,
) {
  if (!signature || !secretKey) return false;
  const expected = createHmac("sha512", secretKey).update(rawBody).digest();
  const received = Buffer.from(signature, "hex");
  return (
    received.length === expected.length && timingSafeEqual(received, expected)
  );
}
