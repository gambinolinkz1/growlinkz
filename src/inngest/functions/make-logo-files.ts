import { inngest } from "@/inngest/client";
import { announceFilesReady } from "@/server/services/files-ready";
import { makeLogoFiles } from "@/server/services/logo-files";
import { LOGO_FILES_REQUESTED_EVENT } from "@/server/services/logo-orders";
import {
  ORDER_ADD_ON_PAID_EVENT,
  ORDER_PAID_EVENT,
} from "@/server/services/orders";

/** Runs for every paid order; does nothing unless it has a logo design. */
export const makeLogoFilesJob = inngest.createFunction(
  {
    id: "make-logo-files",
    triggers: [
      { event: ORDER_PAID_EVENT },
      { event: ORDER_ADD_ON_PAID_EVENT },
      { event: LOGO_FILES_REQUESTED_EVENT },
    ],
  },
  async ({ event, step }) => {
    const orderId = String(event.data.orderId ?? "");
    const result = await step.run("make-files", () => makeLogoFiles(orderId));
    if (result === "delivered") {
      await step.run("announce-files", () => announceFilesReady(orderId));
    }
    return result;
  },
);
