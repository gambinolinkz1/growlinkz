import { inngest } from "@/inngest/client";
import { deliverAddOnEmail } from "@/server/services/order-emails";
import { ORDER_ADD_ON_PAID_EVENT } from "@/server/services/orders";

export const sendAddOnPaidEmails = inngest.createFunction(
  {
    id: "send-add-on-paid-emails",
    triggers: [{ event: ORDER_ADD_ON_PAID_EVENT }],
  },
  async ({ event, step }) => {
    const paymentId = String(event.data.paymentId ?? "");
    const [owner, receipt] = await Promise.all([
      step.run("notify-owner", () => deliverAddOnEmail(paymentId, "owner")),
      step.run("send-receipt", () => deliverAddOnEmail(paymentId, "receipt")),
    ]);
    return { owner, receipt };
  },
);
