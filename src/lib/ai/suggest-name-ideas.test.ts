import { describe, expect, it, vi } from "vitest";

import { suggestNameIdeas } from "./suggest-name-ideas";
import type { AiProvider } from "./types";

const idea = (name: string, rating = 8) => ({
  name,
  meaning: "A strong, high place.",
  rating,
  ratingReason: "Short and memorable.",
});

function fakeProvider(...outputs: unknown[]) {
  const generateJson = vi.fn<AiProvider["generateJson"]>();
  for (const parsed of outputs) {
    generateJson.mockResolvedValueOnce({
      parsed,
      provider: "gemini",
      model: "gemini-3.5-flash-lite",
      costMicros: 500,
      finish: "stop",
    });
  }
  return {
    provider: {
      id: "gemini" as const,
      model: "gemini-3.5-flash-lite",
      generateJson,
    },
    generateJson,
  };
}

const input = {
  description: "We sell and rent apartments in Lekki",
  businessType: "Private limited company (Ltd)",
  feels: ["Premium"],
  requiredEnding: "Limited",
  forbiddenWords: ["national"],
};
const mustEndLimited = (name: string) =>
  / Limited$/.test(name) ? null : "Must end with Limited.";

describe("suggestNameIdeas", () => {
  it("keeps ideas that follow the rules and drops the rest", async () => {
    const { provider } = fakeProvider({
      ideas: [
        idea("Crestgate Homes Limited"),
        idea("Crestgate  Homes Limited"), // duplicate once spaces are tidied
        idea("Lekkivue Properties"), // wrong ending
        idea("Summitview Realty Limited", 11), // rating out of range
        idea("Havenly Homes Limited", 6),
        idea("Keystone Abodes Limited", 7),
      ],
    });
    const result = await suggestNameIdeas(
      { provider, system: "s" },
      input,
      mustEndLimited,
    );
    expect(result.ok && result.output.map((i) => i.name)).toEqual([
      "Crestgate Homes Limited",
      "Havenly Homes Limited",
      "Keystone Abodes Limited",
    ]);
  });

  it("retries when fewer than three ideas survive", async () => {
    const { provider, generateJson } = fakeProvider(
      { ideas: [idea("Crestgate Homes")] },
      {
        ideas: [
          idea("A Limited"),
          idea("B Homes Limited"),
          idea("C Homes Limited"),
        ],
      },
    );
    const result = await suggestNameIdeas(
      { provider, system: "s" },
      input,
      mustEndLimited,
    );
    expect(generateJson).toHaveBeenCalledTimes(2);
    expect(generateJson.mock.calls[1][0].user).toMatch(/Must end with Limited/);
    expect(result.ok).toBe(true);
  });

  it("returns at most six ideas", async () => {
    const many = Array.from({ length: 9 }, (_, i) =>
      idea(`Name${i} Homes Limited`),
    );
    const result = await suggestNameIdeas(
      { provider: fakeProvider({ ideas: many }).provider, system: "s" },
      input,
      mustEndLimited,
    );
    expect(result.ok && result.output).toHaveLength(6);
  });
});
