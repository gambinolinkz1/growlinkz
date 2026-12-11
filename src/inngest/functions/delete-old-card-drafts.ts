import { inngest } from "@/inngest/client";
import { deleteOldCardDrafts } from "@/server/services/card-drafts";

/** Every night, 3am in Lagos. */
export const deleteOldCardDraftsJob = inngest.createFunction(
  {
    id: "delete-old-card-drafts",
    triggers: [{ cron: "TZ=Africa/Lagos 0 3 * * *" }],
  },
  async ({ step }) =>
    step.run("delete-drafts", async () => ({
      deleted: await deleteOldCardDrafts(new Date()),
    })),
);
