import { describe, expect, it } from "vitest";

import { AI_MODELS, aiProviderId, costMicros } from "./config";

describe("aiProviderId", () => {
  it("defaults to Gemini", () => {
    expect(aiProviderId(undefined)).toBe("gemini");
    expect(aiProviderId("")).toBe("gemini");
  });

  it("accepts either provider, ignoring case and spaces", () => {
    expect(aiProviderId(" Anthropic ")).toBe("anthropic");
    expect(aiProviderId("gemini")).toBe("gemini");
  });

  it("rejects anything else", () => {
    expect(() => aiProviderId("openai")).toThrow(/AI_PROVIDER/);
  });
});

describe("costMicros", () => {
  it("prices Gemini Flash-Lite per million tokens", () => {
    expect(
      costMicros(AI_MODELS.gemini, { inputTokens: 1_000_000, outputTokens: 0 }),
    ).toBe(300_000);
    expect(
      costMicros(AI_MODELS.gemini, { inputTokens: 0, outputTokens: 1000 }),
    ).toBe(2500);
  });

  it("prices Anthropic models", () => {
    expect(
      costMicros(AI_MODELS.anthropic, { inputTokens: 1000, outputTokens: 100 }),
    ).toBe(150);
    expect(
      costMicros("claude-opus-5-5", { inputTokens: 1000, outputTokens: 100 }),
    ).toBe(6000);
    expect(
      costMicros("claude-opus-4-8", { inputTokens: 1000, outputTokens: 0 }),
    ).toBe(5000);
  });

  it("never undercounts an unknown model and rounds up", () => {
    expect(
      costMicros("mystery-model", { inputTokens: 1, outputTokens: 1 }),
    ).toBe(30);
    expect(
      costMicros(AI_MODELS.gemini, { inputTokens: 1, outputTokens: 0 }),
    ).toBe(1);
  });
});
