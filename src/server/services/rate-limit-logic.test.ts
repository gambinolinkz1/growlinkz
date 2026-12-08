import { describe, expect, it, vi } from "vitest";

import { RateLimitedError } from "@/server/errors";

import {
  consumeRateLimit,
  RATE_LIMITS,
  type RateLimitDb,
} from "./rate-limit-logic";

function fakeDb(recent: number) {
  return {
    rateLimitEvent: {
      count: vi.fn().mockResolvedValue(recent),
      create: vi.fn().mockResolvedValue({}),
    },
  } as unknown as RateLimitDb & {
    rateLimitEvent: {
      count: ReturnType<typeof vi.fn>;
      create: ReturnType<typeof vi.fn>;
    };
  };
}

const now = new Date("2026-12-05T10:00:00Z");

describe("consumeRateLimit", () => {
  it("records a hit under the limit", async () => {
    const db = fakeDb(RATE_LIMITS["start.name-check"].max - 1);
    await consumeRateLimit(db, "start.name-check", "hash", now);
    expect(db.rateLimitEvent.create).toHaveBeenCalledWith({
      data: { bucket: "start.name-check", ipHash: "hash", createdAt: now },
    });
  });

  it("counts only this bucket, this IP and the last hour", async () => {
    const db = fakeDb(0);
    await consumeRateLimit(db, "start.name-ideas", "hash", now);
    expect(db.rateLimitEvent.count).toHaveBeenCalledWith({
      where: {
        bucket: "start.name-ideas",
        ipHash: "hash",
        createdAt: { gte: new Date("2026-12-05T09:00:00Z") },
      },
    });
  });

  it("refuses at the limit without recording", async () => {
    const db = fakeDb(RATE_LIMITS["start.name-ideas"].max);
    await expect(
      consumeRateLimit(db, "start.name-ideas", "hash", now),
    ).rejects.toBeInstanceOf(RateLimitedError);
    expect(db.rateLimitEvent.create).not.toHaveBeenCalled();
  });
});
