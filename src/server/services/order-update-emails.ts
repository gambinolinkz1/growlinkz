import "server-only";

import { absoluteUrl } from "@/lib/site-url";
import { trackerPath } from "@/lib/tracker-link";
import { db } from "@/server/db";
import { sendEmail } from "@/server/integrations/resend/send-email";
import {
  sendStatusEmail,
  sendTrackerLinkEmail,
  type UpdateEmailDeps,
} from "@/server/services/order-update-email-logic";

function deps(): UpdateEmailDeps {
  return {
    db,
    now: () => new Date(),
    from: process.env.AUDIT_FROM_EMAIL || "Growlinkz <onboarding@resend.dev>",
    trackerUrl: (token) => absoluteUrl(trackerPath(token)),
    send: (email) => sendEmail(email),
  };
}

export function deliverStatusEmail(updateId: string) {
  return sendStatusEmail(deps(), updateId);
}

export function deliverTrackerLinkEmail(orderId: string, requestKey: string) {
  return sendTrackerLinkEmail(deps(), orderId, requestKey);
}
