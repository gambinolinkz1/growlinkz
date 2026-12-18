import { serve } from "inngest/next";

import { deleteOldCardDraftsJob } from "@/inngest/functions/delete-old-card-drafts";
import { helloWorld } from "@/inngest/functions/hello-world";
import { makeCardFilesJob } from "@/inngest/functions/make-card-files";
import { makeLogoFilesJob } from "@/inngest/functions/make-logo-files";
import { sendAddOnPaidEmails } from "@/inngest/functions/send-add-on-paid-emails";
import { sendAuditRequestEmailJob } from "@/inngest/functions/send-audit-request-email";
import { sendLeadDigests } from "@/inngest/functions/send-lead-digests";
import { sendLeadEmails } from "@/inngest/functions/send-lead-emails";
import { sendOrderPaidEmails } from "@/inngest/functions/send-order-paid-emails";
import { sendOrderStatusEmail } from "@/inngest/functions/send-order-status-email";
import { sendTrackerLinkEmail } from "@/inngest/functions/send-tracker-link-email";
import {
  syncAllWebsiteAnalytics,
  syncWebsiteAnalytics,
} from "@/inngest/functions/sync-website-analytics";
import { inngest } from "@/inngest/client";

export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [
    deleteOldCardDraftsJob,
    helloWorld,
    makeCardFilesJob,
    makeLogoFilesJob,
    sendAddOnPaidEmails,
    sendAuditRequestEmailJob,
    sendLeadDigests,
    sendLeadEmails,
    sendOrderPaidEmails,
    sendOrderStatusEmail,
    sendTrackerLinkEmail,
    syncAllWebsiteAnalytics,
    syncWebsiteAnalytics,
  ],
});
