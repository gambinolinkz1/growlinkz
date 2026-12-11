import { inngest } from "@/inngest/client";
import { deleteOldCardDrafts } from "@/server/services/card-drafts";
import { eraseUnpaidOrders } from "@/server/services/unpaid-orders";

/**
 * Nightly clean-up, 3am in Lagos: contact details of people who never paid.
 * The id is from when it only did card drafts; a new one would be a new job.
 */
export const deleteOldCardDraftsJob = inngest.createFunction(
  {
    id: "delete-old-card-drafts",
    name: "Nightly clean-up of unpaid orders and card drafts",
    triggers: [{ cron: "TZ=Africa/Lagos 0 3 * * *" }],
  },
  async ({ step }) => ({
    unpaid: await step.run("erase-unpaid-orders", () =>
      eraseUnpaidOrders(new Date()),
    ),
    drafts: await step.run("delete-drafts", () =>
      deleteOldCardDrafts(new Date()),
    ),
  }),
);
