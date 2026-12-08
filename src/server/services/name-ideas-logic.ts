import { createHash } from "node:crypto";

import type { AiResult } from "@/lib/ai/run-structured";
import {
  nameIdeasOutputSchema,
  type NameIdea,
} from "@/lib/ai/suggest-name-ideas";
import { ServiceUnavailableError } from "@/server/errors";

import type { BusinessType, Feel } from "./names-logic";

export type NameIdeasRequest = {
  description: string;
  type: BusinessType;
  feels: Feel[];
};

const CACHE_DAYS = 30;
const MIN_CACHED_IDEAS = 3;
const DEFAULT_DAILY_LIMIT = 200;

/** AI_DAILY_LIMIT: 0 switches ideas off; anything invalid means the default. */
export function aiDailyLimit(value = process.env.AI_DAILY_LIMIT) {
  const text = (value ?? "").trim();
  return /^\d+$/.test(text) ? Number(text) : DEFAULT_DAILY_LIMIT;
}

/** Same request, same key: case, spacing and feel order don't matter. */
export function nameIdeasKey({ description, type, feels }: NameIdeasRequest) {
  const normalized = JSON.stringify([
    description.trim().toLowerCase().replace(/\s+/g, " "),
    type,
    [...new Set(feels)].sort(),
  ]);
  return createHash("sha256").update(normalized).digest("hex");
}

export function cacheCutoff(now: Date) {
  return new Date(now.getTime() - CACHE_DAYS * 24 * 60 * 60 * 1000);
}

export type NameIdeasDeps = {
  /** Raw cached ideas no older than 30 days, or null. */
  readCache: (key: string) => Promise<unknown>;
  writeCache: (key: string, ideas: NameIdea[]) => Promise<void>;
  /** The naming rules as they are now; null = the name is fine. */
  nameProblem: (name: string) => string | null;
  aiConfigured: boolean;
  dailyLimitReached: () => Promise<boolean>;
  /** Throws RateLimitedError when the visitor is over their hourly limit. */
  consumeRateLimit: () => Promise<void>;
  /** Calls the model once and logs it, whether it works or throws. */
  askAi: () => Promise<AiResult<NameIdea[]>>;
  onError: (error: unknown) => void;
};

function usableCachedIdeas(raw: unknown, nameProblem: (n: string) => unknown) {
  const parsed = nameIdeasOutputSchema.shape.ideas.safeParse(raw);
  if (!parsed.success) return null;
  // The restricted words may have changed since these were saved.
  const ideas = parsed.data.filter((idea) => !nameProblem(idea.name));
  return ideas.length >= MIN_CACHED_IDEAS ? ideas : null;
}

/**
 * Name ideas from the cache, else from the AI within its limits. Cached ideas
 * cost nothing, so they don't use up the visitor's hourly allowance. Any AI
 * problem becomes ServiceUnavailableError; own-name checks don't need AI.
 */
export async function findNameIdeas(
  deps: NameIdeasDeps,
  request: NameIdeasRequest,
): Promise<NameIdea[]> {
  const key = nameIdeasKey(request);
  const cached = usableCachedIdeas(await deps.readCache(key), deps.nameProblem);
  if (cached) return cached;

  if (!deps.aiConfigured) {
    throw new ServiceUnavailableError("AI is not configured");
  }
  if (await deps.dailyLimitReached()) {
    throw new ServiceUnavailableError("AI_DAILY_LIMIT reached");
  }
  await deps.consumeRateLimit();

  let result: AiResult<NameIdea[]>;
  try {
    result = await deps.askAi();
  } catch (error) {
    deps.onError(error);
    throw new ServiceUnavailableError("The AI call failed");
  }
  if (!result.ok) {
    throw new ServiceUnavailableError(`Name ideas failed: ${result.problem}`);
  }
  await deps.writeCache(key, result.output).catch(deps.onError);
  return result.output;
}
