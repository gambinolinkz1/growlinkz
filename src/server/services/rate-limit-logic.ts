import type { PrismaClient } from "@/generated/prisma/client";
import { RateLimitedError } from "@/server/errors";

const HOUR = 60 * 60 * 1000;

/** Hits allowed per hashed IP in each window, per public endpoint. */
export const RATE_LIMITS = {
  "start.name-check": { max: 10, windowMs: HOUR },
  "start.name-ideas": { max: 3, windowMs: HOUR },
  "start.order": { max: 10, windowMs: HOUR },
  "start.track-lookup": { max: 5, windowMs: HOUR },
  "start.document-upload": { max: 30, windowMs: HOUR },
  "start.logo-brief": { max: 5, windowMs: HOUR },
  "start.logo-save": { max: 60, windowMs: HOUR },
  "start.card-save": { max: 60, windowMs: HOUR },
  /** Per client website and visitor; many phones share one IP in Nigeria. */
  "leads.visitor": { max: 30, windowMs: HOUR },
  /** Per client website, whoever posts (key "client:<id>", not an IP). */
  "leads.client": { max: 300, windowMs: HOUR },
  /** Per signed-in user (key "user:<id>"). */
  "portal.change-request": { max: 20, windowMs: HOUR },
  /** Per client (key "client:<id>"): each refresh calls Google several times. */
  "analytics.refresh": { max: 4, windowMs: HOUR },
} as const;
export type RateLimitBucket = keyof typeof RATE_LIMITS;

export type RateLimitDb = {
  rateLimitEvent: Pick<PrismaClient["rateLimitEvent"], "count" | "create">;
};

/** Records one hit, or throws RateLimitedError if the IP is over the limit. */
export async function consumeRateLimit(
  db: RateLimitDb,
  bucket: RateLimitBucket,
  ipHash: string,
  now: Date,
) {
  const limit = RATE_LIMITS[bucket];
  const recent = await db.rateLimitEvent.count({
    where: {
      bucket,
      ipHash,
      createdAt: { gte: new Date(now.getTime() - limit.windowMs) },
    },
  });
  if (recent >= limit.max) {
    throw new RateLimitedError();
  }
  await db.rateLimitEvent.create({ data: { bucket, ipHash, createdAt: now } });
}
