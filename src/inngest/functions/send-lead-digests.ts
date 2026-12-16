import { inngest } from "@/inngest/client";
import { lagosDay } from "@/lib/lagos-time";
import {
  deliverLeadDigest,
  leadDigestMembers,
} from "@/server/services/lead-emails";

/** 7am in Lagos: yesterday's leads, for people who chose one email a day. */
export const sendLeadDigests = inngest.createFunction(
  {
    id: "send-lead-digests",
    triggers: [{ cron: "TZ=Africa/Lagos 0 7 * * *" }],
  },
  async ({ step }) => {
    const { day, members } = await step.run("find-members", async () => ({
      day: lagosDay(new Date(), -1),
      members: await leadDigestMembers(),
    }));
    for (const id of members) {
      await step.run(`digest-${id}`, () => deliverLeadDigest(id, day));
    }
  },
);
