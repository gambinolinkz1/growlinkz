import { createHash } from "node:crypto";

import type { AiLogoBrief } from "@/lib/ai/read-logo-brief";
import type { AiResult } from "@/lib/ai/run-structured";
import {
  briefFromRules,
  completeBrief,
  logoBriefSchema,
  type LogoBrief,
  type LogoBriefInput,
} from "@/lib/logo/brief";

/** Shorter than this says too little to be worth an AI call. */
const MIN_AI_DESCRIPTION = 8;

export function logoBriefKey(description: string) {
  const text = description.trim().toLowerCase().replace(/\s+/g, " ");
  return createHash("sha256").update(text).digest("hex");
}

export type LogoBriefDeps = {
  /** Raw cached answer no older than 30 days, or null. */
  readCache: (key: string) => Promise<unknown>;
  writeCache: (key: string, brief: AiLogoBrief) => Promise<void>;
  aiConfigured: boolean;
  dailyLimitReached: () => Promise<boolean>;
  /** Throws when the visitor is over their hourly limit. */
  consumeRateLimit: () => Promise<void>;
  /** Calls the model once and logs it. */
  askAi: () => Promise<AiResult<AiLogoBrief>>;
  onError: (error: unknown) => void;
};

async function fromAi(deps: LogoBriefDeps, description: string) {
  const key = logoBriefKey(description);
  const cached = logoBriefSchema
    .partial({ moods: true })
    .safeParse(await deps.readCache(key));
  if (cached.success) {
    return { industry: cached.data.industry, moods: cached.data.moods ?? [] };
  }
  if (!deps.aiConfigured || (await deps.dailyLimitReached())) return null;
  await deps.consumeRateLimit();
  const result = await deps.askAi();
  if (!result.ok) return null;
  await deps.writeCache(key, result.output);
  return result.output;
}

/**
 * Industry and feel for the generator. Keyword rules first; the AI is asked
 * once, and only when they find nothing. If it can't help for any reason,
 * the customer still gets logos, with general icons.
 */
export async function resolveLogoBrief(
  deps: LogoBriefDeps,
  input: LogoBriefInput,
): Promise<LogoBrief> {
  const rules = briefFromRules(input);
  if (rules) return rules;
  if (input.description.length < MIN_AI_DESCRIPTION) {
    return completeBrief(input, null);
  }
  try {
    const answer = await fromAi(deps, input.description);
    return completeBrief(input, answer?.industry ?? null, answer?.moods);
  } catch (error) {
    deps.onError(error);
    return completeBrief(input, null);
  }
}
