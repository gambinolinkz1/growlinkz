import type { z } from "zod";

import type { AiProviderId } from "./config";
import type { AiProvider } from "./types";

export type Check<In, Out> = (
  parsed: In,
) => { ok: true; value: Out } | { ok: false; problem: string };

export type AiResult<Out> = {
  provider: AiProviderId;
  model: string;
  costMicros: number;
  attempts: number;
} & (
  | { ok: true; output: Out }
  | { ok: false; problem: string; lastOutput: unknown }
);

const FINISH_PROBLEM = {
  refusal: "The model declined to answer.",
  max_tokens: "The answer was cut off.",
  invalid_json: "The answer was not valid JSON.",
  other: "The model stopped early.",
} as const;

/**
 * Asks the provider for JSON, validates it with `schema` (even when the
 * provider enforced a schema), then runs `check` for rules a schema can't
 * express. Invalid output is retried once with the problem stated, then
 * reported as failed.
 */
export async function runStructured<S extends z.ZodType, Out>(options: {
  provider: AiProvider;
  system: string;
  user: string;
  schema: S;
  check: Check<z.infer<S>, Out>;
  maxTokens: number;
  /** 1 = no retry, when a rule-based answer is good enough. */
  maxAttempts?: 1 | 2;
}): Promise<AiResult<Out>> {
  const maxAttempts = options.maxAttempts ?? 2;
  let total = 0;
  let model = options.provider.model;
  let problem = "";
  let lastOutput: unknown = null;
  const base = () => ({
    provider: options.provider.id,
    model,
    costMicros: total,
  });

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const user =
      attempt === 1
        ? options.user
        : `${options.user}\n\nYour previous answer was rejected: ${problem} Answer again, following every rule.`;
    const reply = await options.provider.generateJson({
      system: options.system,
      user,
      schema: options.schema,
      maxTokens: options.maxTokens,
    });
    model = reply.model;
    total += reply.costMicros;
    lastOutput = reply.parsed;

    if (reply.finish !== "stop") {
      problem = FINISH_PROBLEM[reply.finish];
      continue;
    }
    const parsed = options.schema.safeParse(reply.parsed);
    if (!parsed.success) {
      problem = "The answer did not match the required JSON shape.";
      continue;
    }
    const checked = options.check(parsed.data);
    if (checked.ok) {
      return { ...base(), ok: true, output: checked.value, attempts: attempt };
    }
    problem = checked.problem;
  }

  return { ...base(), ok: false, problem, lastOutput, attempts: maxAttempts };
}
