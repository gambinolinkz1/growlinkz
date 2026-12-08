import "server-only";

import * as Sentry from "@sentry/nextjs";

import { db } from "@/server/db";

/** Words CAC restricts, pending ones included: they only add a warning. */
export async function listRestrictedWords() {
  const rows = await db.restrictedWord.findMany({
    select: { word: true },
    orderBy: { word: "asc" },
  });
  if (rows.length === 0) {
    Sentry.captureMessage("RestrictedWord is empty: names aren't screened");
  }
  return rows.map((row) => row.word);
}
