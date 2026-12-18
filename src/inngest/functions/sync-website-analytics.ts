import { inngest } from "@/inngest/client";
import { ANALYTICS_SYNC_EVENT } from "@/server/services/website-analytics-admin";
import {
  connectedClientIds,
  syncClientAnalytics,
} from "@/server/services/website-analytics-sync";

/** 4am in Lagos: one sync per connected client, each its own run. */
export const syncAllWebsiteAnalytics = inngest.createFunction(
  {
    id: "sync-all-website-analytics",
    name: "Daily GA4 and Search Console sync",
    triggers: [{ cron: "TZ=Africa/Lagos 0 4 * * *" }],
  },
  async ({ step }) => {
    const ids = await step.run("find-clients", () => connectedClientIds());
    if (ids.length) {
      await step.sendEvent(
        "queue-syncs",
        ids.map((clientId) => ({
          name: ANALYTICS_SYNC_EVENT,
          data: { clientId },
        })),
      );
    }
    return { queued: ids.length };
  },
);

/**
 * One client's sync, from the daily job or "Refresh now". One at a time per
 * client, and a few at once overall, to stay inside Google's quotas.
 */
export const syncWebsiteAnalytics = inngest.createFunction(
  {
    id: "sync-website-analytics",
    name: "Sync one client's website analytics",
    triggers: [{ event: ANALYTICS_SYNC_EVENT }],
    concurrency: [{ limit: 3 }, { key: "event.data.clientId", limit: 1 }],
    retries: 3,
  },
  async ({ event, step }) => {
    const clientId = String(event.data.clientId);
    return step.run("sync", () => syncClientAnalytics(clientId));
  },
);
