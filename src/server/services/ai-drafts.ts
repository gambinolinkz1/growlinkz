import "server-only";

import type { AiDraftKind, Prisma } from "@/generated/prisma/client";
import type { AiResult } from "@/lib/ai/run-structured";
import { db } from "@/server/db";

/** True once public (/start) AI calls in the last 24 h reach `limit`. */
export async function publicAiLimitReached(limit: number, now = new Date()) {
  const count = await db.aiDraft.count({
    where: {
      clientId: null,
      createdAt: { gte: new Date(now.getTime() - 24 * 60 * 60 * 1000) },
    },
  });
  return count >= limit;
}

/**
 * Saves a public tool's AI call with its cost. SENT = shown to the visitor;
 * FAILED = still invalid after the retry, or the call itself failed.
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
