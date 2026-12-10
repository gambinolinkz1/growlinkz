import "server-only";

import * as Sentry from "@sentry/nextjs";

import { getAiProvider, isAiConfigured, loadPrompt } from "@/lib/ai/provider";
import { readLogoBrief, type AiLogoBrief } from "@/lib/ai/read-logo-brief";
import type { AiResult } from "@/lib/ai/run-structured";
import type { LogoBriefInput } from "@/lib/logo/brief";
import { db } from "@/server/db";
import { RateLimitedError } from "@/server/errors";
import {
  logPublicAiCall,
  publicAiLimitReached,
} from "@/server/services/ai-drafts";
import { hashClientIp } from "@/server/services/ip-hash";
import { resolveLogoBrief } from "@/server/services/logo-brief-logic";
import { aiDailyLimit, cacheCutoff } from "@/server/services/name-ideas-logic";
import { consumeRateLimit } from "@/server/services/rate-limit-logic";

async function askAi(description: string) {
  const provider = getAiProvider();
  const system = await loadPrompt("read-logo-brief");
  let result: AiResult<AiLogoBrief>;
  try {
    result = await readLogoBrief({ provider, system }, description);
  } catch (error) {
    // Failed calls count towards AI_DAILY_LIMIT too.
    await logPublicAiCall(
      "LOGO_BRIEF",
      { description },
      {
        ok: false,
        problem: "The model call failed.",
        lastOutput: null,
        provider: provider.id,
        model: provider.model,
        costMicros: 0,
        attempts: 1,
      },
    );
    throw error;
  }
  await logPublicAiCall("LOGO_BRIEF", { description }, result);
  return result;
}

/** Industry and feel for the logo builder: rules, then at most one AI call. */
export function getLogoBrief(input: LogoBriefInput, ip: string) {
  const now = new Date();
  return resolveLogoBrief(
    {
      readCache: async (key) => {
        const row = await db.logoBriefCache.findFirst({
          where: { key, createdAt: { gte: cacheCutoff(now) } },
        });
        return row?.brief ?? null;
      },
      writeCache: async (key, brief) => {
        await db.logoBriefCache.upsert({
          where: { key },
          create: { key, brief, createdAt: now },
          update: { brief, createdAt: now },
        });
      },
      aiConfigured: isAiConfigured(),
      dailyLimitReached: () => publicAiLimitReached(aiDailyLimit(), now),
      consumeRateLimit: () =>
        consumeRateLimit(db, "start.logo-brief", hashClientIp(ip), now),
      askAi: () => askAi(input.description),
      onError: (error) => {
        // Over the hourly limit is expected; they get general icons.
        if (error instanceof RateLimitedError) return;
        Sentry.captureException(error, {
          tags: { action: "start.logo-brief" },
        });
      },
    },
    input,
  );
}
