import * as Sentry from "@sentry/nextjs";

import { receivePaystackWebhook } from "@/server/services/orders";

export async function POST(request: Request) {
  try {
    const status = await receivePaystackWebhook(
      await request.text(),
      request.headers.get("x-paystack-signature"),
    );
    return new Response(null, { status });
  } catch (error) {
    Sentry.captureException(error, { tags: { action: "paystack.webhook" } });
    // Paystack sends the event again.
    return new Response(null, { status: 500 });
  }
}
