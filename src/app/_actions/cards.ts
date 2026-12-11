"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";

import type { PlaceOrderState } from "@/app/_actions/place-order";
import { clientIp } from "@/lib/client-ip";
import { requestOrigin } from "@/lib/request-origin";
import { getSiteUrl } from "@/lib/site-url";
import { trackerPath } from "@/lib/tracker-link";
import {
  addCardSchema,
  cardOrderSchema,
  cardQrRequestSchema,
  replaceCardSchema,
  saveCardSchema,
} from "@/lib/validation/card";
import { requireAdminSection } from "@/server/access";
import { runAction, type ActionResult } from "@/server/run-action";
import { addCardToOrder } from "@/server/services/card-add-on";
import { replaceOrderCard } from "@/server/services/card-admin";
import { saveCardDraft } from "@/server/services/card-drafts";
import { placeCardOrder } from "@/server/services/card-orders";
import { makeQr } from "@/server/services/card-qr";

async function requestContext() {
  const headerList = await headers();
  return {
    ip: clientIp(headerList),
    // Return to the site they ordered on (previews differ from production).
    origin: requestOrigin(headerList) ?? getSiteUrl().origin,
  };
}

/** The code as they type. Short inputs, nothing stored, so no rate limit. */
export async function makeCardQr(
  input: unknown,
): Promise<ActionResult<ReturnType<typeof makeQr>>> {
  return runAction(cardQrRequestSchema, input, "start.card-qr", async (qr) =>
    makeQr(qr),
  );
}

export async function saveCard(
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  return runAction(saveCardSchema, input, "start.card-save", async (draft) => ({
    id: await saveCardDraft(draft, await requestContext()),
  }));
}

/** A new order for cards alone, then on to Paystack. */
export async function submitCardOrder(
  input: unknown,
): Promise<PlaceOrderState> {
  const parsed = cardOrderSchema.safeParse(input);
  if (!parsed.success) {
    return {
      status: "error",
      message: "Please check the highlighted fields.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }
  const result = await runAction(
    cardOrderSchema,
    input,
    "start.card-order",
    async (order) => placeCardOrder(order, await requestContext()),
  );
  return result.ok
    ? { status: "redirect", url: result.data }
    : { status: "error", message: result.message };
}

/** From the tracker: free if it's all paid for, else on to Paystack. */
export async function addCard(
  input: unknown,
): Promise<ActionResult<{ status: "added" } | { status: "pay"; url: string }>> {
  return runAction(addCardSchema, input, "start.card-add", async (request) => {
    const result = await addCardToOrder(request, await requestContext());
    // The tracker they go back to shows the card, not the old offer.
    if (result.status === "added") revalidatePath(trackerPath(request.token));
    return result;
  });
}

/** OWNER and DESIGNER only: the service checks the role against the order. */
export async function replaceCard(input: unknown): Promise<ActionResult<null>> {
  return runAction(replaceCardSchema, input, "admin.card", async (request) => {
    const viewer = await requireAdminSection("orders");
    await replaceOrderCard(viewer, request);
    revalidatePath(`/admin/orders/${request.orderId}`, "layout");
    return null;
  });
}
