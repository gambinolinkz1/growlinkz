import { beforeEach, describe, expect, it, vi } from "vitest";

import { logoBriefKey, resolveLogoBrief } from "./logo-brief-logic";

const answer = { industry: "food" as const, moods: ["Local" as const] };
const deps = {
  readCache: vi.fn(),
  writeCache: vi.fn(),
  aiConfigured: true,
  dailyLimitReached: vi.fn(),
  consumeRateLimit: vi.fn(),
  askAi: vi.fn(),
  onError: vi.fn(),
};
const unclear = {
  description: "Qwerty zxcv plumbus",
  industry: null,
  moods: [],
};

beforeEach(() => {
  vi.resetAllMocks();
  deps.readCache.mockResolvedValue(null);
  deps.dailyLimitReached.mockResolvedValue(false);
  deps.askAi.mockResolvedValue({ ok: true, output: answer });
});

describe("resolveLogoBrief", () => {
  it("never asks the AI when the rules find the industry", async () => {
    const brief = await resolveLogoBrief(deps, {
      ...unclear,
      description: "We rent apartments",
    });
    expect(brief.industry).toBe("real-estate");
    expect(deps.readCache).not.toHaveBeenCalled();
    expect(deps.askAi).not.toHaveBeenCalled();
  });

  it("asks once when they don't, and caches the answer", async () => {
    await expect(resolveLogoBrief(deps, unclear)).resolves.toMatchObject(
      answer,
    );
    expect(deps.consumeRateLimit).toHaveBeenCalledOnce();
    expect(deps.askAi).toHaveBeenCalledOnce();
    expect(deps.writeCache).toHaveBeenCalledWith(
      logoBriefKey("  qwerty ZXCV  plumbus"),
      answer,
    );
  });

  it("uses the cache without a call or a rate limit", async () => {
    deps.readCache.mockResolvedValue(answer);
    await expect(resolveLogoBrief(deps, unclear)).resolves.toMatchObject(
      answer,
    );
    expect(deps.askAi).not.toHaveBeenCalled();
    expect(deps.consumeRateLimit).not.toHaveBeenCalled();
  });

  it("still gives a general brief when the AI can't help", async () => {
    const general = { industry: null };
    await expect(
      resolveLogoBrief({ ...deps, aiConfigured: false }, unclear),
    ).resolves.toMatchObject(general);
    deps.dailyLimitReached.mockResolvedValue(true);
    await expect(resolveLogoBrief(deps, unclear)).resolves.toMatchObject(
      general,
    );
    expect(deps.askAi).not.toHaveBeenCalled();

    deps.dailyLimitReached.mockResolvedValue(false);
    deps.consumeRateLimit.mockRejectedValueOnce(new Error("limited"));
    await expect(resolveLogoBrief(deps, unclear)).resolves.toMatchObject(
      general,
    );
    expect(deps.askAi).not.toHaveBeenCalled();

    deps.askAi.mockResolvedValue({ ok: false });
    await expect(resolveLogoBrief(deps, unclear)).resolves.toMatchObject(
      general,
    );
    expect(deps.writeCache).not.toHaveBeenCalled();
  });
});
