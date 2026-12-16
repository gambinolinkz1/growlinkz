"use server";

import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

import { requestOrigin } from "@/lib/request-origin";
import { getSiteUrl } from "@/lib/site-url";
import { clientIdSchema } from "@/lib/validation/client-admin";
import {
  changeRequestSchema,
  leadEmailsSchema,
  leadStatusSchema,
  payInvoiceSchema,
} from "@/lib/validation/portal";
import { requireClientAccess, requirePortalAccess } from "@/server/access";
import { runFormAction, type FormState } from "@/server/run-form-action";
import { createChangeRequest } from "@/server/services/change-requests";
import { createInvoiceCheckout } from "@/server/services/invoices";
import { setLeadEmails } from "@/server/services/lead-emails";
import { setLeadStatus } from "@/server/services/leads";
import { PORTAL_CLIENT_COOKIE } from "@/server/services/portal";

/** Every action names its client and is checked against it, not the cookie. */
export async function switchClient(form: FormData) {
  const { clientId } = clientIdSchema.parse(Object.fromEntries(form));
  await requireClientAccess(clientId);
  (await cookies()).set(PORTAL_CLIENT_COOKIE, clientId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/portal",
  });
  redirect("/portal/dashboard");
}

export async function saveLeadStatus(_previous: FormState, form: FormData) {
  return runFormAction(
    leadStatusSchema,
    form,
    "portal.lead-status",
    async (input) => {
      await requirePortalAccess(input.clientId, "leads");
      await setLeadStatus(input);
      revalidatePath("/portal/leads");
      return "Saved";
    },
  );
}

export async function saveLeadEmails(_previous: FormState, form: FormData) {
  return runFormAction(
    leadEmailsSchema,
    form,
    "portal.lead-emails",
    async ({ clientId, leadEmails }) => {
      const user = await requirePortalAccess(clientId, "leads");
      await setLeadEmails(user.id, clientId, leadEmails);
      revalidatePath("/portal/leads");
      return "Saved";
    },
  );
}

export async function requestChange(_previous: FormState, form: FormData) {
  return runFormAction(
    changeRequestSchema,
    form,
    "portal.change-request",
    async (input) => {
      const user = await requirePortalAccess(input.clientId, "website");
      await createChangeRequest(user.id, input);
      revalidatePath("/portal/website");
      return "Sent. We’ll get back to you within 1 working day.";
    },
  );
}

export async function payInvoice(_previous: FormState, form: FormData) {
  const state = await runFormAction(
    payInvoiceSchema,
    form,
    "portal.pay-invoice",
    async (ids) => {
      await requirePortalAccess(ids.clientId, "billing");
      const base = requestOrigin(await headers()) ?? getSiteUrl().origin;
      const back = new URL("/portal/billing", base).href;
      const link = await createInvoiceCheckout(ids, {
        // Paystack adds ?reference=… to this one.
        callbackUrl: back,
        cancelUrl: back,
      });
      return { message: "Opening Paystack…", link };
    },
  );
  if (state.link) redirect(state.link);
  return state;
}
