import type { z } from "zod";

import type { AiProviderId } from "./config";

export type JsonRequest = {
  system: string;
  user: string;
  schema: z.ZodType;
  maxTokens: number;
};

/** One model call. `parsed` is the raw JSON, or null if there was none. */
export type JsonReply = {
  parsed: unknown;
  provider: AiProviderId;
  model: string;
  costMicros: number;
  /** "stop" when the model finished normally; anything else is suspect. */
  finish: "stop" | "refusal" | "max_tokens" | "invalid_json" | "other";
};

/** What every provider in lib/ai/providers implements. */
export interface AiProvider {
  readonly id: AiProviderId;
  readonly model: string;
  /** Asks for JSON matching `schema`. Callers still validate with zod. */
  generateJson(request: JsonRequest): Promise<JsonReply>;
}
