import { inngest } from "@/inngest/client";
import {
  deliverLeadEmail,
  leadEmailMembers,
} from "@/server/services/lead-emails";
import { LEAD_CREATED_EVENT } from "@/server/services/lead-intake";

/** A step per person, so a retry never emails someone twice. */
export const sendLeadEmails = inngest.createFunction(
  { id: "send-lead-emails", triggers: [{ event: LEAD_CREATED_EVENT }] },
  async ({ event, step }) => {
    const leadId = String(event.data.leadId ?? "");
    const members = await step.run("find-members", () =>
      leadEmailMembers(leadId),
    );
    for (const id of members) {
      await step.run(`email-${id}`, () => deliverLeadEmail(leadId, id));
    }
  },
);
