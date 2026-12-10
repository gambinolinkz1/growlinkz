import { inngest } from "@/inngest/client";
import { TRACKER_LINK_EVENT } from "@/server/services/order-tracker";
import { deliverTrackerLinkEmail } from "@/server/services/order-update-emails";

export const sendTrackerLinkEmail = inngest.createFunction(
  { id: "send-tracker-link-email", triggers: [{ event: TRACKER_LINK_EVENT }] },
  async ({ event, step }) => {
    const orderId = String(event.data.orderId ?? "");
    const requestKey = String(event.data.requestKey ?? orderId);
    return step.run("email-link", () =>
      deliverTrackerLinkEmail(orderId, requestKey),
    );
  },
);
