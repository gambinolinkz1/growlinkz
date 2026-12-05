export type AiProviderId = "gemini" | "anthropic";

/**
 * The model each provider uses. Gemini Flash-Lite is the fast, low-cost
 * default while we test; switch with AI_PROVIDER.
 */
export const AI_MODELS: Record<AiProviderId, string> = {
  gemini: "gemini-3.5-flash-lite",
  anthropic: "claude-haiku-5-5",
};

/** Which provider lib/ai uses: AI_PROVIDER, default "gemini". */
export function aiProviderId(value = process.env.AI_PROVIDER): AiProviderId {
  const id = (value ?? "").trim().toLowerCase() || "gemini";
  if (id === "gemini" || id === "anthropic") return id;
  throw new Error(
    `AI_PROVIDER must be "gemini" or "anthropic", not "${value}"`,
  );
}

/**
 * US$ per million tokens, which is also micro-dollars per token. Anthropic
 * fallback models are listed so a rescued call is costed at its own rate.
 * Gemini output includes thinking tokens.
 */
const PRICES: Record<string, { input: number; output: number }> = {
  "gemini-3.5-flash-lite": { input: 0.3, output: 2.5 },
  "claude-haiku-5-5": { input: 0.1, output: 0.5 },
  "claude-opus-5-5": { input: 4, output: 20 },
  "claude-opus-5": { input: 5, output: 25 },
  "claude-opus-4-8": { input: 5, output: 25 },
  "claude-sonnet-5-5": { input: 2, output: 10 },
  "claude-sonnet-5": { input: 2, output: 10 },
};

export type TokenUsage = {
  inputTokens: number;
  outputTokens: number;
  cacheWriteTokens?: number;
  cacheReadTokens?: number;
};

/**
 * Cost of one call in micro-dollars (1,000,000 = US$1), rounded up. A model
 * missing from PRICES is costed at the dearest listed rate, so the log
 * never undercounts.
 */
export function costMicros(model: string, usage: TokenUsage) {
  const price = PRICES[model] ?? { input: 5, output: 25 };
  const input =
    usage.inputTokens +
    (usage.cacheWriteTokens ?? 0) * 1.25 +
    (usage.cacheReadTokens ?? 0) * 0.1;
  return Math.ceil(input * price.input + usage.outputTokens * price.output);
}
