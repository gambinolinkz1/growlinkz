import { ApiError, GoogleGenAI, ThinkingLevel } from "@google/genai";
import { z } from "zod";

import { IntegrationError } from "@/server/errors";

import { AI_MODELS, costMicros } from "../config";
import type { AiProvider, JsonReply } from "../types";

const TIMEOUT_MS = 30_000;
const MAX_ATTEMPTS = 2;

function isRetryable(status: number) {
  return status === 429 || status >= 500;
}

/** Gemini takes standard JSON Schema; drop the $schema marker it doesn't need. */
export function toGeminiSchema(schema: z.ZodType) {
  const jsonSchema: Record<string, unknown> = { ...z.toJSONSchema(schema) };
  delete jsonSchema.$schema;
  return jsonSchema;
}

export function createGeminiProvider(apiKey: string): AiProvider {
  const client = new GoogleGenAI({ apiKey });
  const model = AI_MODELS.gemini;

  async function generate(request: Parameters<AiProvider["generateJson"]>[0]) {
    for (let attempt = 1; ; attempt++) {
      try {
        return await client.models.generateContent({
          model,
          contents: request.user,
          config: {
            systemInstruction: request.system,
            maxOutputTokens: request.maxTokens,
            responseMimeType: "application/json",
            responseJsonSchema: toGeminiSchema(request.schema),
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            abortSignal: AbortSignal.timeout(TIMEOUT_MS),
          },
        });
      } catch (error) {
        const status = error instanceof ApiError ? error.status : undefined;
        if (
          status !== undefined &&
          isRetryable(status) &&
          attempt < MAX_ATTEMPTS
        )
          continue;
        throw new IntegrationError(
          "gemini",
          error instanceof Error ? error.message : "Gemini request failed",
          status,
        );
      }
    }
  }

  return {
    id: "gemini",
    model,
    async generateJson(request): Promise<JsonReply> {
      const response = await generate(request);
      const usage = response.usageMetadata;
      const cost = costMicros(model, {
        inputTokens: usage?.promptTokenCount ?? 0,
        outputTokens:
          (usage?.candidatesTokenCount ?? 0) + (usage?.thoughtsTokenCount ?? 0),
      });
      const reason = response.candidates?.[0]?.finishReason;
      const finish =
        reason === "STOP"
          ? "stop"
          : reason === "MAX_TOKENS"
            ? "max_tokens"
            : reason === "SAFETY" || response.promptFeedback?.blockReason
              ? "refusal"
              : "other";

      let parsed: unknown = null;
      if (finish === "stop") {
        try {
          parsed = JSON.parse(response.text ?? "");
        } catch {
          return {
            parsed: null,
            provider: "gemini",
            model,
            costMicros: cost,
            finish: "invalid_json",
          };
        }
      }
      return { parsed, provider: "gemini", model, costMicros: cost, finish };
    },
  };
}
