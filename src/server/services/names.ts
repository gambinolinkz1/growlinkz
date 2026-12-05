import "server-only";

import * as Sentry from "@sentry/nextjs";
import type { z } from "zod";

import { getAiProvider, isAiConfigured, loadPrompt } from "@/lib/ai/provider";
import { classifyScuml } from "@/lib/ai/classify-scuml";
import { suggestNameIdeas, type NameIdea } from "@/lib/ai/suggest-name-ideas";
import type {
  nameCheckSchema,
  nameIdeasSchema,
} from "@/lib/validation/name-check";
import { db } from "@/server/db";
import { ServiceUnavailableError } from "@/server/errors";
import { getCacLookupProvider } from "@/server/integrations/cac-lookup";
import { getDomainCheckProvider } from "@/server/integrations/domains";
import {
  logPublicAiCall,
  publicAiCapReached,
} from "@/server/services/ai-drafts";
import { hashClientIp } from "@/server/services/ip-hash";
import {
  BUSINESS_TYPES,
  checkName,
  ideaNameProblem,
  RESTRICTED_WORDS,
  requiredEnding,
  type NameCheckDeps,
  type NameCheckResult,
  type Verdict,
} from "@/server/services/names-logic";
import { consumeRateLimit } from "@/server/services/rate-limit-logic";
import {
  matchScumlByKeywords,
  toCategoryOptions,
  toScumlResult,
  type ScumlResult,
} from "@/server/services/scuml-logic";
import { listScumlCategories } from "@/server/services/scuml";

function deps(): NameCheckDeps {
  return { cac: getCacLookupProvider(), domains: getDomainCheckProvider() };
}

function usesTestData(d: NameCheckDeps) {
  return d.cac.isMock || d.domains.isMock;
}

export type NameCheckReport = {
  first: NameCheckResult;
  backup: NameCheckResult;
  scuml: ScumlResult;
  usesTestData: boolean;
};

type NameCheckInput = z.infer<typeof nameCheckSchema>;

/**
 * AI classification from the ScumlCategory table, logged as an AiDraft.
 * Falls back to the keyword matcher (same table) if the AI is unavailable.
 */
async function checkScuml(input: NameCheckInput): Promise<ScumlResult> {
  const rows = await listScumlCategories();
  const fallback = () =>
    matchScumlByKeywords(input.description, input.type, rows);
  if (rows.length === 0 || !isAiConfigured() || (await publicAiCapReached())) {
    return fallback();
  }

  const aiInput = {
    description: input.description,
    businessType: BUSINESS_TYPES[input.type],
  };
  try {
    const result = await classifyScuml(
      { provider: getAiProvider(), system: await loadPrompt("classify-scuml") },
      aiInput,
      toCategoryOptions(rows),
    );
    await logPublicAiCall("SCUML_CHECK", aiInput, result);
    return result.ok ? toScumlResult(result.output, rows) : fallback();
  } catch (error) {
    Sentry.captureException(error, { tags: { action: "start.scuml-ai" } });
    return fallback();
  }
}

export async function runNameCheck(
  input: NameCheckInput,
  ip: string,
): Promise<NameCheckReport> {
  await consumeRateLimit(db, "start.name-check", hashClientIp(ip), new Date());
  const d = deps();
  const [first, backup, scuml] = await Promise.all([
    checkName(d, input.first, input.type),
    checkName(d, input.backup, input.type),
    checkScuml(input),
  ]);
  return { first, backup, scuml, usesTestData: usesTestData(d) };
}

export type NameIdeaResult = NameIdea & { verdict: Verdict };

export async function getNameIdeas(
  input: z.infer<typeof nameIdeasSchema>,
  ip: string,
): Promise<{ ideas: NameIdeaResult[]; usesTestData: boolean }> {
  await consumeRateLimit(db, "start.name-ideas", hashClientIp(ip), new Date());
  if (!isAiConfigured() || (await publicAiCapReached())) {
    throw new ServiceUnavailableError("Name ideas are unavailable");
  }

  const aiInput = {
    description: input.description,
    businessType: BUSINESS_TYPES[input.type],
    feels: input.feels,
    requiredEnding: requiredEnding(input.type),
    forbiddenWords: RESTRICTED_WORDS,
  };
  const result = await suggestNameIdeas(
    {
      provider: getAiProvider(),
      system: await loadPrompt("suggest-name-ideas"),
    },
    aiInput,
    (name) => ideaNameProblem(name, input.type),
  );
  await logPublicAiCall("NAME_IDEAS", aiInput, result);
  if (!result.ok) {
    throw new ServiceUnavailableError(`Name ideas failed: ${result.problem}`);
  }

  const d = deps();
  const ideas = await Promise.all(
    result.output.map(async (idea) => {
      const cac = await d.cac.searchName(idea.name);
      const verdict: Verdict = cac.exactMatch
        ? "taken"
        : cac.similar.length > 0
          ? "risky"
          : "clear";
      return { ...idea, verdict };
    }),
  );
  return { ideas, usesTestData: d.cac.isMock };
}
