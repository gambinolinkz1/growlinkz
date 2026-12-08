import "server-only";

import * as Sentry from "@sentry/nextjs";

import { getAiProvider, isAiConfigured, loadPrompt } from "@/lib/ai/provider";
import type { AiResult } from "@/lib/ai/run-structured";
import { suggestNameIdeas, type NameIdea } from "@/lib/ai/suggest-name-ideas";
import { db } from "@/server/db";
import {
  logPublicAiCall,
  publicAiLimitReached,
} from "@/server/services/ai-drafts";
import { hashClientIp } from "@/server/services/ip-hash";
import {
  aiDailyLimit,
  cacheCutoff,
  findNameIdeas,
  type NameIdeasRequest,
} from "@/server/services/name-ideas-logic";
import {
  BUSINESS_TYPES,
  ideaNameProblem,
  requiredEnding,
} from "@/server/services/names-logic";
import { consumeRateLimit } from "@/server/services/rate-limit-logic";
import { listRestrictedWords } from "@/server/services/restricted-words";

async function askAi(
  request: NameIdeasRequest,
  restrictedWords: string[],
  nameProblem: (name: string) => string | null,
) {
  const input = {
    description: request.description,
    businessType: BUSINESS_TYPES[request.type],
    feels: request.feels,
    requiredEnding: requiredEnding(request.type),
    forbiddenWords: restrictedWords,
  };
  const provider = getAiProvider();
  const system = await loadPrompt("suggest-name-ideas");
  let result: AiResult<NameIdea[]>;
  try {
    result = await suggestNameIdeas({ provider, system }, input, nameProblem);
  } catch (error) {
    // Failed calls count towards AI_DAILY_LIMIT too.
    await logPublicAiCall("NAME_IDEAS", input, {
      ok: false,
      problem: "The model call failed.",
      lastOutput: null,
      provider: provider.id,
      model: provider.model,
      costMicros: 0,
      attempts: 1,
    });
    throw error;
  }
  await logPublicAiCall("NAME_IDEAS", input, result);
  return result;
}

/** "Suggest names": the only place /start uses AI. */
export async function getNameIdeas(
  request: NameIdeasRequest,
  ip: string,
): Promise<NameIdea[]> {
  const now = new Date();
  const restrictedWords = await listRestrictedWords();
  const nameProblem = (name: string) =>
    ideaNameProblem(name, request.type, restrictedWords);

  return findNameIdeas(
    {
      readCache: async (key) => {
        const row = await db.nameIdeasCache.findFirst({
          where: { key, createdAt: { gte: cacheCutoff(now) } },
        });
        return row?.ideas ?? null;
      },
      writeCache: async (key, ideas) => {
        await db.nameIdeasCache.upsert({
          where: { key },
          create: { key, ideas, createdAt: now },
          update: { ideas, createdAt: now },
        });
      },
      nameProblem,
      aiConfigured: isAiConfigured(),
      dailyLimitReached: () => publicAiLimitReached(aiDailyLimit(), now),
      consumeRateLimit: () =>
        consumeRateLimit(db, "start.name-ideas", hashClientIp(ip), now),
      askAi: () => askAi(request, restrictedWords, nameProblem),
      onError: (error) =>
        Sentry.captureException(error, {
          tags: { action: "start.name-ideas" },
        }),
    },
    request,
  );
}
