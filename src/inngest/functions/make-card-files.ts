import { inngest } from "@/inngest/client";
import { CARD_FILES_REQUESTED_EVENT } from "@/server/services/card-add-on";
import { makeCardFiles } from "@/server/services/card-files";
import { announceFilesReady } from "@/server/services/files-ready";
import {
  ORDER_ADD_ON_PAID_EVENT,
  ORDER_PAID_EVENT,
} from "@/server/services/orders";

/** Runs for every paid order; does nothing unless it has a card design. */
export const makeCardFilesJob = inngest.createFunction(
  {
    id: "make-card-files",
    triggers: [
      { event: ORDER_PAID_EVENT },
      { event: ORDER_ADD_ON_PAID_EVENT },
      { event: CARD_FILES_REQUESTED_EVENT },
    ],
  },
  async ({ event, step }) => {
    const orderId = String(event.data.orderId ?? "");
    const result = await step.run("make-files", () => makeCardFiles(orderId));
    if (result === "delivered") {
      await step.run("announce-files", () => announceFilesReady(orderId));
    }
    return result;
  },
);
