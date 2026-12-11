"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";

import { clientIp } from "@/lib/client-ip";
import { logoBriefInputSchema, type LogoBrief } from "@/lib/logo/brief";
import { requestOrigin } from "@/lib/request-origin";
import { getSiteUrl } from "@/lib/site-url";
import { trackerPath } from "@/lib/tracker-link";
import {
  addLogoSchema,
  replaceLogoSchema,
  saveLogoSchema,
} from "@/lib/validation/logo";
import { requireAdminSection } from "@/server/access";
import { runAction, type ActionResult } from "@/server/run-action";
import { replaceOrderLogo } from "@/server/services/logo-admin";
import { getLogoBrief } from "@/server/services/logo-brief";
import { saveLogoDraft } from "@/server/services/logo-drafts";
import { addLogoToOrder } from "@/server/services/logo-orders";

export type LogoResult<T> = ActionResult<T>;

/** Industry and feel from the description. */
export async function readBrief(
  input: unknown,
): Promise<LogoResult<LogoBrief>> {
  return runAction(
    logoBriefInputSchema,
    input,
    "start.logo-brief",
    async (brief) => getLogoBrief(brief, clientIp(await headers())),
  );
}

export async function saveLogo(
  input: unknown,
): Promise<LogoResult<{ id: string }>> {
  return runAction(saveLogoSchema, input, "start.logo-save", async (draft) => ({
    id: await saveLogoDraft(draft, { ip: clientIp(await headers()) }),
  }));
}

/** From the tracker: free if a logo was bought, else on to Paystack. */
export async function addLogo(
  input: unknown,
): Promise<LogoResult<{ status: "added" } | { status: "pay"; url: string }>> {
  return runAction(addLogoSchema, input, "start.logo-add", async (request) => {
    const headerList = await headers();
    const result = await addLogoToOrder(request, {
      ip: clientIp(headerList),
      origin: requestOrigin(headerList) ?? getSiteUrl().origin,
    });
    // The tracker they go back to shows the logo, not the old offer.
    if (result.status === "added") revalidatePath(trackerPath(request.token));
    return result;
  });
}

/** OWNER and DESIGNER only: the service checks the role against the order. */
export async function replaceLogo(input: unknown): Promise<LogoResult<null>> {
  return runAction(replaceLogoSchema, input, "admin.logo", async (request) => {
    const viewer = await requireAdminSection("orders");
    await replaceOrderLogo(viewer, request);
    revalidatePath(`/admin/orders/${request.orderId}`, "layout");
    return null;
  });
}
