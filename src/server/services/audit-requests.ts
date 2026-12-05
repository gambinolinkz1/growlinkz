import "server-only";

import * as Sentry from "@sentry/nextjs";

import { inngest } from "@/inngest/client";
import type { AuditRequestInput } from "@/lib/validation/audit-request";
import { db } from "@/server/db";
import { sendEmail } from "@/server/integrations/resend/send-email";
import {
  createAuditRequest,
  sendAuditRequestEmail,
} from "@/server/services/audit-request-logic";
import { hashClientIp } from "@/server/services/ip-hash";

export const AUDIT_REQUESTED_EVENT = "audit/requested";

export async function submitAuditRequest(input: AuditRequestInput, ip: string) {
  return createAuditRequest(
    {
      db,
      now: new Date(),
      // The request is already saved; a failed enqueue must not fail the
      // visitor's submission. emailedAt stays null so the team can follow up.
      enqueueEmail: async (auditRequestId) => {
        try {
          await inngest.send({
            name: AUDIT_REQUESTED_EVENT,
            data: { auditRequestId },
          });
        } catch (error) {
          Sentry.captureException(error, {
            tags: { action: "audit-request.enqueue" },
            extra: { auditRequestId },
          });
        }
      },
    },
    input,
    hashClientIp(ip),
  );
}

function teamRecipients() {
  const to = (process.env.AUDIT_TEAM_EMAIL ?? "")
    .split(",")
    .map((email) => email.trim())
    .filter(Boolean);
  if (to.length === 0) {
    throw new Error("AUDIT_TEAM_EMAIL is not set");
  }
  return to;
}

export async function deliverAuditRequestEmail(auditRequestId: string) {
  return sendAuditRequestEmail(
    {
      db,
      now: () => new Date(),
      from: process.env.AUDIT_FROM_EMAIL || "Growlinkz <onboarding@resend.dev>",
      to: teamRecipients(),
      send: (email) => sendEmail(email),
    },
    auditRequestId,
  );
}
