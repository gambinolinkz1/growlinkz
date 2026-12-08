import { describe, expect, it, vi } from "vitest";

import { RateLimitedError, ServiceUnavailableError } from "@/server/errors";

import {
  aiDailyLimit,
  cacheCutoff,
  findNameIdeas,
  nameIdeasKey,
  type NameIdeasDeps,
  type NameIdeasRequest,
} from "./name-ideas-logic";

const request: NameIdeasRequest = {
  description: "We sell apartments in Lekki",
  type: "LTD",
  feels: ["Premium", "Local"],
};
const ideas = ["Crestgate", "Lekkivue", "Havenly"].map((word) => ({
  name: `${word} Homes Limited`,
  meaning: "A meaning",
  rating: 8,
  ratingReason: "Clear",
}));
const meta = {
  provider: "gemini" as const,
  model: "m",
  costMicros: 1,
  attempts: 1,
};

function deps(overrides: Partial<NameIdeasDeps> = {}) {
  return {
    readCache: vi.fn().mockResolvedValue(null),
    writeCache: vi.fn().mockResolvedValue(undefined),
    nameProblem: () => null,
    aiConfigured: true,
    dailyLimitReached: vi.fn().mockResolvedValue(false),
    consumeRateLimit: vi.fn().mockResolvedValue(undefined),
    askAi: vi.fn().mockResolvedValue({ ...meta, ok: true, output: ideas }),
    onError: vi.fn(),
    ...overrides,
  } satisfies NameIdeasDeps;
}

describe("aiDailyLimit", () => {
  it("defaults to 200, and 0 switches ideas off", () => {
    expect(aiDailyLimit("")).toBe(200);
    expect(aiDailyLimit("lots")).toBe(200);
    expect(aiDailyLimit("-5")).toBe(200);
    expect(aiDailyLimit("50")).toBe(50);
    expect(aiDailyLimit("0")).toBe(0);
  });
});

describe("nameIdeasKey", () => {
  it("ignores case, spacing and feel order", () => {
    expect(
      nameIdeasKey({
        ...request,
        description: "  we SELL  apartments in lekki ",
        feels: ["Local", "Premium"],
      }),
    ).toBe(nameIdeasKey(request));
  });

  it("changes with the business type and feels", () => {
    expect(nameIdeasKey({ ...request, type: "TRUSTEE" })).not.toBe(
      nameIdeasKey(request),
    );
    expect(nameIdeasKey({ ...request, feels: [] })).not.toBe(
      nameIdeasKey(request),
    );
  });
});

describe("cacheCutoff", () => {
  it("is 30 days ago", () => {
    expect(cacheCutoff(new Date("2026-12-31T00:00:00Z"))).toEqual(
      new Date("2026-12-01T00:00:00Z"),
    );
  });
});

describe("findNameIdeas", () => {
  it("asks the AI once and caches the answer", async () => {
    const d = deps();
    await expect(findNameIdeas(d, request)).resolves.toEqual(ideas);
    expect(d.consumeRateLimit).toHaveBeenCalledOnce();
    expect(d.writeCache).toHaveBeenCalledWith(nameIdeasKey(request), ideas);
  });

  it("serves cached ideas without AI or the hourly allowance", async () => {
    const d = deps({
      readCache: vi.fn().mockResolvedValue(ideas),
      aiConfigured: false,
    });
    await expect(findNameIdeas(d, request)).resolves.toEqual(ideas);
    expect(d.askAi).not.toHaveBeenCalled();
    expect(d.consumeRateLimit).not.toHaveBeenCalled();
  });

  it("drops cached ideas that break today's rules", async () => {
    const d = deps({
      readCache: vi.fn().mockResolvedValue(ideas),
      nameProblem: (name) => (name.startsWith("Crest") ? "restricted" : null),
    });
    await findNameIdeas(d, request);
    expect(d.askAi).toHaveBeenCalledOnce();
  });

  it("stops at the hourly and daily limits before calling the AI", async () => {
    const hourly = deps({
      consumeRateLimit: vi.fn().mockRejectedValue(new RateLimitedError()),
    });
    await expect(findNameIdeas(hourly, request)).rejects.toBeInstanceOf(
      RateLimitedError,
    );
    const daily = deps({ dailyLimitReached: vi.fn().mockResolvedValue(true) });
    await expect(findNameIdeas(daily, request)).rejects.toBeInstanceOf(
      ServiceUnavailableError,
    );
    expect(daily.consumeRateLimit).not.toHaveBeenCalled();
    expect(hourly.askAi).not.toHaveBeenCalled();
    expect(daily.askAi).not.toHaveBeenCalled();
  });

  it("is unavailable, not broken, when Gemini fails", async () => {
    const down = deps({ askAi: vi.fn().mockRejectedValue(new Error("503")) });
    await expect(findNameIdeas(down, request)).rejects.toBeInstanceOf(
      ServiceUnavailableError,
    );
    expect(down.onError).toHaveBeenCalledOnce();

    const invalid = deps({
      askAi: vi.fn().mockResolvedValue({
        ...meta,
        ok: false,
        problem: "bad",
        lastOutput: null,
      }),
    });
    await expect(findNameIdeas(invalid, request)).rejects.toBeInstanceOf(
      ServiceUnavailableError,
    );
    expect(invalid.writeCache).not.toHaveBeenCalled();
  });

  it("still returns ideas when they can't be cached", async () => {
    const d = deps({ writeCache: vi.fn().mockRejectedValue(new Error("db")) });
    await expect(findNameIdeas(d, request)).resolves.toEqual(ideas);
    expect(d.onError).toHaveBeenCalledOnce();
  });
});
