import "server-only";

import type { AiDraftKind, Prisma } from "@/generated/prisma/client";
import type { AiResult } from "@/lib/ai/run-structured";
import { db } from "@/server/db";

/** Most public (/start) AI calls per rolling 24 h, across all visitors. */
export const PUBLIC_AI_DAILY_CAP = 1000;

/** True once public AI calls hit the daily cap; callers fall back or refuse. */
export async function publicAiCapReached(now = new Date()) {
  const count = await db.aiDraft.count({
    where: {
      clientId: null,
      createdAt: { gte: new Date(now.getTime() - 24 * 60 * 60 * 1000) },
    },
  });
  return count >= PUBLIC_AI_DAILY_CAP;
}

/**
 * Saves a public tool's AI call with its cost. SENT = shown to the visitor;
 * FAILED = still invalid after the retry.
 */
export async function logPublicAiCall<T>(
  kind: AiDraftKind,
  input: Prisma.InputJsonValue,
  result: AiResult<T>,
) {
  await db.aiDraft.create({
    data: {
      kind,
      input,
      output: (result.ok
        ? result.output
        : {
            problem: result.problem,
            lastOutput: result.lastOutput ?? null,
          }) as Prisma.InputJsonValue,
      status: result.ok ? "SENT" : "FAILED",
      provider: result.provider,
      model: result.model,
      costMicros: result.costMicros,
    },
  });
}
