import { describe, expect, it, vi } from "vitest";

import { classifyScuml, type ScumlCategoryOption } from "./classify-scuml";
import type { AiProvider } from "./types";

const categories: ScumlCategoryOption[] = [
  {
    slug: "real-estate",
    name: "Real estate agents",
    requirement: "REQUIRED",
    keywords: ["rent"],
  },
  {
    slug: "consultants",
    name: "Consultants",
    requirement: "MAY_BE_REQUIRED",
    keywords: ["consulting"],
  },
];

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
  businessType: "Ltd",
};

const answer = {
  status: "required",
  categorySlug: "real-estate",
  reason: "You rent out property.",
  basedOn: "rent apartments",
  followUpQuestion: null,
};

describe("classifyScuml", () => {
  it("returns a category from the list, the reason and the cost", async () => {
    const { provider } = fakeProvider(answer);
    const result = await classifyScuml(
      { provider, system: "s" },
      input,
      categories,
    );
    expect(result).toMatchObject({
      ok: true,
      attempts: 1,
      provider: "gemini",
      model: "gemini-3.5-flash-lite",
      costMicros: 500,
      output: {
        status: "required",
        category: { slug: "real-estate" },
        basedOn: "rent apartments",
      },
    });
  });

  it("sends only the given categories to the model", async () => {
    const { provider, generateJson } = fakeProvider(answer);
    await classifyScuml({ provider, system: "s" }, input, categories);
    const sent = JSON.parse(generateJson.mock.calls[0][0].user);
    expect(sent.categories.map((c: { slug: string }) => c.slug)).toEqual([
      "real-estate",
      "consultants",
    ]);
  });

  it("retries once when the slug is not on the list, then fails", async () => {
    const { provider, generateJson } = fakeProvider(
      { ...answer, categorySlug: "casinos" },
      { ...answer, categorySlug: "banks" },
    );
    const result = await classifyScuml(
      { provider, system: "s" },
      input,
      categories,
    );
    expect(generateJson).toHaveBeenCalledTimes(2);
    expect(result).toMatchObject({ ok: false, attempts: 2, costMicros: 1000 });
    expect(generateJson.mock.calls[1][0].user).toMatch(
      /previous answer was rejected/,
    );
  });

  it("recovers on the retry", async () => {
    const { provider } = fakeProvider(
      { ...answer, status: "not_required" },
      answer,
    );
    const result = await classifyScuml(
      { provider, system: "s" },
      input,
      categories,
    );
    expect(result).toMatchObject({ ok: true, attempts: 2 });
  });

  it("never upgrades a may-be-required category to required", async () => {
    const { provider } = fakeProvider({
      ...answer,
      categorySlug: "consultants",
      basedOn: null,
    });
    const result = await classifyScuml(
      { provider, system: "s" },
      input,
      categories,
    );
    expect(result.ok && result.output.status).toBe("maybe");
  });

  it("needs a follow-up question for maybe without a category", async () => {
    const vague = {
      ...answer,
      status: "maybe",
      categorySlug: null,
      followUpQuestion: null,
    };
    const { provider } = fakeProvider(vague, {
      ...vague,
      followUpQuestion: "Do you hold client money?",
    });
    const result = await classifyScuml(
      { provider, system: "s" },
      input,
      categories,
    );
    expect(result).toMatchObject({
      ok: true,
      output: { followUpQuestion: "Do you hold client money?" },
    });
  });

  it("drops a basedOn quote the customer never wrote", async () => {
    const { provider } = fakeProvider({ ...answer, basedOn: "luxury villas" });
    const result = await classifyScuml(
      { provider, system: "s" },
      input,
      categories,
    );
    expect(result.ok && result.output.basedOn).toBeNull();
  });

  it("treats a refusal as invalid output", async () => {
    const generateJson = vi.fn<AiProvider["generateJson"]>().mockResolvedValue({
      parsed: null,
      provider: "anthropic",
      model: "claude-opus-5-5",
      costMicros: 0,
      finish: "refusal",
    });
    const provider = {
      id: "anthropic" as const,
      model: "claude-opus-5-5",
      generateJson,
    };
    const result = await classifyScuml(
      { provider, system: "s" },
      input,
      categories,
    );
    expect(result).toMatchObject({
      ok: false,
      problem: "The model declined to answer.",
    });
  });
});
