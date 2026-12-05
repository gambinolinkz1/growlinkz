import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";

import { IntegrationError } from "@/server/errors";

import { AI_MODELS, costMicros } from "../config";
import type { AiProvider, JsonReply } from "../types";

export function createAnthropicProvider(apiKey: string): AiProvider {
  // The SDK retries 429/5xx itself; 30 s stops a stuck call holding a page open.
  const client = new Anthropic({ apiKey, timeout: 30_000 });
  const model = AI_MODELS.anthropic;

  return {
    id: "anthropic",
    model,
    async generateJson({
      system,
      user,
      schema,
      maxTokens,
    }): Promise<JsonReply> {
      try {
        const response = await client.beta.messages.parse({
          model,
          max_tokens: maxTokens,
          // On a policy decline the API retries on a suitable model in the same call.
          betas: ["server-side-fallback-2026-07-01"],
          fallbacks: "default",
          // Short, simple tasks: low effort keeps cost and latency down.
          output_config: { effort: "low", format: betaZodOutputFormat(schema) },
          system,
          messages: [{ role: "user", content: user }],
        });
        const finish =
          response.stop_reason === "end_turn"
            ? "stop"
            : response.stop_reason === "refusal"
              ? "refusal"
              : response.stop_reason === "max_tokens"
                ? "max_tokens"
                : "other";
        return {
          parsed: finish === "stop" ? response.parsed_output : null,
          provider: "anthropic",
          model: response.model,
          costMicros: costMicros(response.model, {
            inputTokens: response.usage.input_tokens,
            outputTokens: response.usage.output_tokens,
            cacheWriteTokens: response.usage.cache_creation_input_tokens ?? 0,
            cacheReadTokens: response.usage.cache_read_input_tokens ?? 0,
          }),
          finish,
        };
      } catch (error) {
        if (error instanceof Anthropic.APIError) {
          throw new IntegrationError("anthropic", error.message, error.status);
        }
        // Output the SDK couldn't parse: invalid, so it gets the retry.
        if (error instanceof Anthropic.AnthropicError) {
          return {
            parsed: null,
            provider: "anthropic",
            model,
            costMicros: 0,
            finish: "invalid_json",
          };
        }
        throw error;
      }
    },
  };
}
