export type PaystackMode = "off" | "test" | "live";

/** Server only: never expose the key itself. */
export function paystackMode(
  key = process.env.PAYSTACK_SECRET_KEY,
): PaystackMode {
  if (key?.startsWith("sk_live_")) return "live";
  return key?.startsWith("sk_test_") ? "test" : "off";
}
