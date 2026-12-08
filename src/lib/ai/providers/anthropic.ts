import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";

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
        const response = await client.messages.parse({
          model,
          max_tokens: maxTokens,
          // Short, simple tasks: low effort keeps cost and latency down.
          // (Haiku has no server-side fallback; a refusal gets runStructured's retry.)
          output_config: { effort: "low", format: zodOutputFormat(schema) },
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
