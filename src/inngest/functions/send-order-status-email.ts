import { inngest } from "@/inngest/client";
import { ORDER_STATUS_CHANGED_EVENT } from "@/server/services/order-admin-actions";
import { deliverStatusEmail } from "@/server/services/order-update-emails";

export const sendOrderStatusEmail = inngest.createFunction(
  {
    id: "send-order-status-email",
    triggers: [{ event: ORDER_STATUS_CHANGED_EVENT }],
  },
  async ({ event, step }) => {
    const updateId = String(event.data.updateId ?? "");
    return step.run("email-customer", () => deliverStatusEmail(updateId));
  },
);
