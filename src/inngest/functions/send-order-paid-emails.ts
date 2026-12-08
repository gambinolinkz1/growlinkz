import { inngest } from "@/inngest/client";
import { deliverOrderEmail } from "@/server/services/order-emails";
import { ORDER_PAID_EVENT } from "@/server/services/orders";

export const sendOrderPaidEmails = inngest.createFunction(
  { id: "send-order-paid-emails", triggers: [{ event: ORDER_PAID_EVENT }] },
  async ({ event, step }) => {
    const orderId = String(event.data.orderId ?? "");
    // Side by side, so a bad customer address never hides the order from us.
    const [owner, receipt] = await Promise.all([
      step.run("notify-owner", () => deliverOrderEmail(orderId, "owner")),
      step.run("send-receipt", () => deliverOrderEmail(orderId, "receipt")),
    ]);
    return { owner, receipt };
  },
);
