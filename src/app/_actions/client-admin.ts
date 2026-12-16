"use server";

import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

import { requestOrigin } from "@/lib/request-origin";
import {
  clientIdSchema,
  createClientSchema,
  invoiceIdSchema,
  invoiceSchema,
  inviteSchema,
  previewReportSchema,
  removeInviteSchema,
  removeMemberSchema,
  reportSchema,
  reportStatusSchema,
  requestStatusSchema,
  updateClientSchema,
  uploadSchema,
  websiteSchema,
} from "@/lib/validation/client-admin";
import { getSiteUrl } from "@/lib/site-url";
import {
  requireAdminClient,
  requireAdminSection,
  requireAgencyRole,
} from "@/server/access";
import { runFormAction, type FormState } from "@/server/run-form-action";
import { setRequestStatus } from "@/server/services/change-requests";
import { startClientUpload } from "@/server/services/client-files";
import {
  inviteToClient,
  removeMember,
  withdrawInvite,
} from "@/server/services/client-invites";
import {
  createClient,
  updateClient,
  updateWebsite,
} from "@/server/services/clients-admin";
import {
  cancelInvoice,
  createInvoice,
  createPaymentLink,
  tryPaymentLink,
} from "@/server/services/invoices";
import { replaceLeadKey } from "@/server/services/lead-key";
import { PORTAL_CLIENT_COOKIE } from "@/server/services/portal";
import { saveReport, setReportStatus } from "@/server/services/reports";

type ClientUpload = Awaited<ReturnType<typeof startClientUpload>>;

const refresh = (clientId: string) =>
  revalidatePath(`/admin/clients/${clientId}`);
const origin = async () =>
  requestOrigin(await headers()) ?? getSiteUrl().origin;

export async function addClient(_previous: FormState, form: FormData) {
  let clientId: string | undefined;
  const state = await runFormAction(
    createClientSchema,
    form,
    "admin.client-create",
    async (input) => {
      const viewer = await requireAdminSection("clients");
      clientId = await createClient(viewer, input);
      return "Client added";
    },
  );
  if (clientId) redirect(`/admin/clients/${clientId}`);
  return state;
}

export async function saveClient(_previous: FormState, form: FormData) {
  return runFormAction(
    updateClientSchema,
    form,
    "admin.client-update",
    async (input) => {
      await updateClient(await requireAdminClient(input.clientId), input);
      refresh(input.clientId);
      return "Saved";
    },
  );
}

export async function sendInvite(_previous: FormState, form: FormData) {
  return runFormAction(
    inviteSchema,
    form,
    "admin.client-invite",
    async (input) => {
      const { id } = await requireAdminClient(input.clientId);
      try {
        await inviteToClient(id, input);
      } finally {
        refresh(input.clientId);
      }
      return `Invitation sent to ${input.email}`;
    },
  );
}

export async function cancelInvite(_previous: FormState, form: FormData) {
  return runFormAction(
    removeInviteSchema,
    form,
    "admin.client-uninvite",
    async (input) => {
      const { id } = await requireAdminClient(input.clientId);
      await withdrawInvite(id, input);
      refresh(input.clientId);
      return "Invitation withdrawn";
    },
  );
}

export async function dropMember(_previous: FormState, form: FormData) {
  return runFormAction(
    removeMemberSchema,
    form,
    "admin.client-member",
    async (input) => {
      const { id } = await requireAdminClient(input.clientId);
      await removeMember(id, input);
      refresh(input.clientId);
      return "Access removed";
    },
  );
}

/** Step 1 of an upload: the browser then PUTs the file to `uploadUrl`. */
export async function startUpload(
  input: unknown,
): Promise<{ message: string; upload?: ClientUpload }> {
  const uploads: ClientUpload[] = [];
  const { message } = await runFormAction(
    uploadSchema,
    input as Record<string, unknown>,
    "admin.client-upload",
    async (parsed) => {
      await requireAdminClient(
        parsed.clientId,
        parsed.kind === "report" ? "reports" : "clients",
      );
      uploads.push(await startClientUpload(parsed));
      return "Ready";
    },
  );
  return { message, upload: uploads[0] };
}

export async function saveWebsite(input: unknown) {
  return runFormAction(
    websiteSchema,
    input as Record<string, unknown>,
    "admin.client-website",
    async (parsed) => {
      await requireAdminClient(parsed.clientId);
      await updateWebsite(parsed);
      refresh(parsed.clientId);
      return "Saved. The client sees this now.";
    },
  );
}

export async function addReport(input: unknown) {
  return runFormAction(
    reportSchema,
    input as Record<string, unknown>,
    "admin.client-report",
    async (parsed) => {
      const { id } = await requireAdminClient(parsed.clientId, "reports");
      await saveReport(id, parsed);
      refresh(parsed.clientId);
      return "Saved as a draft. Publish it when it’s ready.";
    },
  );
}

export async function saveReportStatus(_previous: FormState, form: FormData) {
  return runFormAction(
    reportStatusSchema,
    form,
    "admin.report-status",
    async (input) => {
      const { id } = await requireAdminClient(input.clientId, "reports");
      await setReportStatus(id, input);
      refresh(input.clientId);
      return input.status === "PUBLISHED"
        ? "Published. The client sees it now."
        : "Back to draft. The client can’t see it.";
    },
  );
}

export async function newLeadKey(_previous: FormState, form: FormData) {
  return runFormAction(
    clientIdSchema,
    form,
    "admin.lead-key",
    async ({ clientId }) => {
      const { id } = await requireAdminClient(clientId);
      const secret = await replaceLeadKey(id, clientId);
      refresh(clientId);
      return { message: "Copy this now. We can’t show it again.", secret };
    },
  );
}

export async function addInvoice(_previous: FormState, form: FormData) {
  return runFormAction(
    invoiceSchema,
    form,
    "admin.invoice-create",
    async (input) => {
      const { id } = await requireAgencyRole("OWNER");
      const invoice = await createInvoice(id, input);
      const link = await tryPaymentLink(
        { clientId: input.clientId, invoiceId: invoice.id },
        await origin(),
      );
      refresh(input.clientId);
      return link
        ? { message: "Invoice made. Payment link:", link }
        : "Invoice made, but Paystack gave no link. Try “Payment link” below.";
    },
  );
}

export async function getPaymentLink(_previous: FormState, form: FormData) {
  return runFormAction(
    invoiceIdSchema,
    form,
    "admin.invoice-link",
    async (ids) => {
      await requireAgencyRole("OWNER");
      return {
        message: "Payment link:",
        link: await createPaymentLink(ids, await origin()),
      };
    },
  );
}

export async function voidInvoice(_previous: FormState, form: FormData) {
  return runFormAction(
    invoiceIdSchema,
    form,
    "admin.invoice-cancel",
    async (ids) => {
      const { id } = await requireAgencyRole("OWNER");
      await cancelInvoice(id, ids);
      refresh(ids.clientId);
      return "Invoice cancelled";
    },
  );
}

export async function saveRequestStatus(_previous: FormState, form: FormData) {
  return runFormAction(
    requestStatusSchema,
    form,
    "admin.change-request",
    async (input) => {
      await setRequestStatus(await requireAdminSection("inbox"), input);
      revalidatePath("/admin", "layout");
      return "Saved";
    },
  );
}

async function openPortalOn(clientId: string) {
  (await cookies()).set(PORTAL_CLIENT_COOKIE, clientId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/portal",
  });
}

/** "View as client": opens the portal on this client. */
export async function viewAsClient(form: FormData) {
  const { clientId } = clientIdSchema.parse(Object.fromEntries(form));
  await requireAdminClient(clientId);
  await openPortalOn(clientId);
  redirect("/portal/dashboard");
}

/** "Preview as client": one report as the client will see it, draft or not. */
export async function previewReport(form: FormData) {
  const { clientId, month } = previewReportSchema.parse(
    Object.fromEntries(form),
  );
  await requireAgencyRole("OWNER");
  await openPortalOn(clientId);
  redirect(`/portal/reports/${month}?preview=1`);
}
