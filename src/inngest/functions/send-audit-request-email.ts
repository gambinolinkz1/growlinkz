import { inngest } from "@/inngest/client";
import {
  AUDIT_REQUESTED_EVENT,
  deliverAuditRequestEmail,
} from "@/server/services/audit-requests";

export const sendAuditRequestEmailJob = inngest.createFunction(
  {
    id: "send-audit-request-email",
    triggers: [{ event: AUDIT_REQUESTED_EVENT }],
  },
  async ({ event, step }) => {
    const auditRequestId = String(event.data.auditRequestId ?? "");
    return step.run("send-team-email", () =>
      deliverAuditRequestEmail(auditRequestId),
    );
  },
);
