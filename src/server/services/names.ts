import "server-only";

import * as Sentry from "@sentry/nextjs";
import type { z } from "zod";

import type { nameCheckSchema } from "@/lib/validation/name-check";
import { db } from "@/server/db";
import { getCacProvider } from "@/server/integrations/cac";
import { lookupDomain } from "@/server/integrations/domains";
import {
  checkName,
  type NameCheckDeps,
  type NameCheckResult,
} from "@/server/services/check-name";
import { hashClientIp } from "@/server/services/ip-hash";
import { consumeRateLimit } from "@/server/services/rate-limit-logic";
import { listRestrictedWords } from "@/server/services/restricted-words";
import { listActiveScumlCategories } from "@/server/services/scuml";
import {
  matchScumlCategory,
  toScumlCard,
  type ScumlCardData,
} from "@/server/services/scuml-logic";

export type NameCheckReport = {
  first: NameCheckResult;
  backup: NameCheckResult;
  /** null = no category matched; the page then shows no SCUML card. */
  scuml: ScumlCardData | null;
  /** Opens /start/order for these names; null if saving failed. */
  checkId: string | null;
};

const capture = (error: unknown) => {
  Sentry.captureException(error, { tags: { action: "start.name-check" } });
};

/** Checks both names and saves a NameCheck for the lawyer. No AI. */
export async function runNameCheck(
  input: z.infer<typeof nameCheckSchema>,
  ip: string,
): Promise<NameCheckReport> {
  await consumeRateLimit(db, "start.name-check", hashClientIp(ip), new Date());
  const [restrictedWords, categories] = await Promise.all([
    listRestrictedWords(),
    listActiveScumlCategories(),
  ]);
  if (categories.length === 0) {
    Sentry.captureMessage("No active ScumlCategory: no SCUML card can show");
  }

  const deps: NameCheckDeps = {
    cac: getCacProvider(),
    lookupDomain,
    restrictedWords,
    onCacError: capture,
  };
  const [first, backup] = await Promise.all([
    checkName(deps, input.first, input.type),
    checkName(deps, input.backup, input.type),
  ]);
  const match = matchScumlCategory(input.description, input.type, categories);

  // The visitor still gets their results if saving fails.
  const saved = await db.nameCheck
    .create({
      data: {
        description: input.description,
        businessType: input.type,
        firstName: input.first,
        backupName: input.backup,
        rulesResult: { first: first.rules, backup: backup.rules },
        scumlCategoryId: match?.category.id ?? null,
        scumlBasedOn: match?.basedOn ?? null,
      },
      select: { id: true },
    })
    .catch((error: unknown) => {
      capture(error);
      return null;
    });

  return {
    first,
    backup,
    scuml: toScumlCard(match),
    checkId: saved?.id ?? null,
  };
}
