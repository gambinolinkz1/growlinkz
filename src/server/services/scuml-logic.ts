import type { ScumlCategory } from "@/generated/prisma/client";
import { findHits } from "@/lib/keyword-match";

import type { BusinessType } from "./names-logic";

export type ScumlCategoryRow = Pick<
  ScumlCategory,
  "id" | "slug" | "name" | "keywords" | "status"
>;

export type ScumlMatch = {
  category: ScumlCategoryRow;
  /** The words in the description that matched; null when the type decided. */
  basedOn: string | null;
};

/** What the SCUML card shows. Guidance only: the lawyer confirms. */
export type ScumlCardData = { categoryName: string; pendingApproval: boolean };

/**
 * Matches the description to a ScumlCategory row, or returns null. The
 * category mentioned most wins, then the one mentioned first. Rules only, no
 * AI; it can never return a category that isn't in the table.
 */
export function matchScumlCategory(
  description: string,
  type: BusinessType,
  rows: ScumlCategoryRow[],
): ScumlMatch | null {
  const [best] = rows
    .map((category) => {
      const hits = findHits(description, category.keywords);
      return { category, hits, first: Math.min(...hits.keys()) };
    })
    .filter(({ hits }) => hits.size > 0)
    .sort((a, b) => b.hits.size - a.hits.size || a.first - b.first);
  if (best) {
    return {
      category: best.category,
      basedOn: best.hits.get(best.first) ?? null,
    };
  }

  // Incorporated trustees are NGOs and churches, even when the description
  // doesn't say so.
  const nonProfit =
    type === "TRUSTEE" && rows.find((row) => row.slug === "non-profit");
  return nonProfit ? { category: nonProfit, basedOn: null } : null;
}

/** null = no match, and then no SCUML card is shown at all. */
export function toScumlCard(match: ScumlMatch | null): ScumlCardData | null {
  return (
    match && {
      categoryName: match.category.name,
      pendingApproval: match.category.status !== "APPROVED",
    }
  );
}
