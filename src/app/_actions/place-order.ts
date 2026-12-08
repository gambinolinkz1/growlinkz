"use server";

import * as Sentry from "@sentry/nextjs";
import { headers } from "next/headers";
import { z } from "zod";

import { clientIp } from "@/lib/client-ip";
import { requestOrigin } from "@/lib/request-origin";
import { getSiteUrl } from "@/lib/site-url";
import { orderSchema, type OrderInput } from "@/lib/validation/order";
import { RateLimitedError, ValidationError } from "@/server/errors";
import { placeOrder } from "@/server/services/orders";

export type PlaceOrderState =
  | { status: "redirect"; url: string }
  | {
      status: "error";
      message: string;
      fieldErrors?: Partial<Record<keyof OrderInput, string[]>>;
    };

export async function submitOrder(input: unknown): Promise<PlaceOrderState> {
  const parsed = orderSchema.safeParse(input);
  if (!parsed.success) {
    return {
      status: "error",
      message: "Please check the highlighted fields.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }
  try {
    const headerList = await headers();
    // Return to the site they ordered on (previews differ from production).
    const origin = requestOrigin(headerList) ?? getSiteUrl().origin;
    const url = await placeOrder(parsed.data, {
      ip: clientIp(headerList),
      origin,
    });
    return { status: "redirect", url };
  } catch (error) {
    if (error instanceof ValidationError) {
      return { status: "error", message: error.message };
    }
    if (error instanceof RateLimitedError) {
      return {
        status: "error",
        message:
          "You’ve tried a few times in the last hour. Please try again later, or order on WhatsApp.",
      };
    }
    Sentry.captureException(error, { tags: { action: "start.order" } });
    return {
      status: "error",
      message:
        "We couldn’t open the payment page. You haven’t been charged. Please try again.",
    };
  }
}
