import "server-only";

import { absoluteUrl } from "@/lib/site-url";
import { db } from "@/server/db";
import { sendEmail } from "@/server/integrations/resend/send-email";
import { sendOrderEmail } from "@/server/services/order-email-logic";
import { parseOwnerEmails } from "@/server/services/user-sync";

export function deliverOrderEmail(orderId: string, kind: "receipt" | "owner") {
  return sendOrderEmail(
    {
      db,
      now: () => new Date(),
      from: process.env.AUDIT_FROM_EMAIL || "Growlinkz <onboarding@resend.dev>",
      ownerEmails: [...parseOwnerEmails(process.env.OWNER_EMAILS)],
      orderUrl: (id) => absoluteUrl(`/start/orders/${id}`),
      send: (email) => sendEmail(email),
    },
    orderId,
    kind,
  );
}
