import { serve } from "inngest/next";

import { helloWorld } from "@/inngest/functions/hello-world";
import { sendAuditRequestEmailJob } from "@/inngest/functions/send-audit-request-email";
import { sendOrderPaidEmails } from "@/inngest/functions/send-order-paid-emails";
import { inngest } from "@/inngest/client";

export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [helloWorld, sendAuditRequestEmailJob, sendOrderPaidEmails],
});
