import "server-only";

import { readFile } from "node:fs/promises";
import path from "node:path";

import { IntegrationError } from "@/server/errors";

import { aiProviderId, type AiProviderId } from "./config";
import { createAnthropicProvider } from "./providers/anthropic";
import { createGeminiProvider } from "./providers/gemini";
import type { AiProvider } from "./types";

const KEY_ENV: Record<AiProviderId, "GEMINI_API_KEY" | "ANTHROPIC_API_KEY"> = {
  gemini: "GEMINI_API_KEY",
  anthropic: "ANTHROPIC_API_KEY",
};

let cached: AiProvider | undefined;

/** True when AI_PROVIDER is valid and its key is set. */
export function isAiConfigured() {
  try {
    return Boolean(process.env[KEY_ENV[aiProviderId()]]);
  } catch {
    return false;
  }
}

/** The provider AI_PROVIDER picks (default Gemini), created once. */
export function getAiProvider(): AiProvider {
  const id = aiProviderId();
  if (cached?.id === id) return cached;
  const key = process.env[KEY_ENV[id]];
  if (!key) throw new IntegrationError(id, `${KEY_ENV[id]} is not set`);
  cached =
    id === "gemini" ? createGeminiProvider(key) : createAnthropicProvider(key);
  return cached;
}

/** Provider-neutral prompts in lib/ai/prompts/*.md (traced in next.config.ts). */
export function loadPrompt(name: string) {
  return readFile(
    path.join(process.cwd(), "src/lib/ai/prompts", `${name}.md`),
    "utf8",
  );
}
