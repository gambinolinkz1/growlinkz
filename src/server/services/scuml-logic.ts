import type { ScumlCategory } from "@/generated/prisma/client";

import type { BusinessType } from "./names-logic";

export type ScumlCategoryRow = Pick<
  ScumlCategory,
  "id" | "slug" | "name" | "requirement" | "keywords" | "reason" | "status"
>;

export type ScumlMatch = {
  category: ScumlCategoryRow;
  /** The keyword found in the description; null when the type decided it. */
  basedOn: string | null;
};

/** What the SCUML card shows. Guidance only: the lawyer confirms. */
export type ScumlCardData = {
  required: boolean;
  categoryName: string;
  pendingApproval: boolean;
  reason: string;
  basedOn: string | null;
};

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Matches the description to a ScumlCategory row by keyword, or returns null.
 * Rules only, no AI; it can never return a category that isn't in the table.
 */
export function matchScumlCategory(
  description: string,
  type: BusinessType,
  rows: ScumlCategoryRow[],
): ScumlMatch | null {
  const lower = description.toLowerCase();
  const matches: ScumlMatch[] = rows.flatMap((category) => {
    const phrase = category.keywords.find((keyword) =>
      new RegExp(`\\b${escapeRegExp(keyword.toLowerCase())}\\b`).test(lower),
    );
    return phrase ? [{ category, basedOn: phrase }] : [];
  });

  // Incorporated trustees (NGOs, churches) fall under the non-profit
  // category even when the description doesn't say so.
  if (matches.length === 0 && type === "TRUSTEE") {
    const nonProfit = rows.find((r) => r.slug === "non-profit");
    if (nonProfit) return { category: nonProfit, basedOn: null };
  }

  return (
    matches.find((m) => m.category.requirement === "REQUIRED") ??
    matches[0] ??
    null
  );
}

/** null = no match, and then no SCUML card is shown at all. */
export function toScumlCard(match: ScumlMatch | null): ScumlCardData | null {
  if (!match) return null;
  const { category, basedOn } = match;
  return {
    required: category.requirement === "REQUIRED",
    categoryName: category.name,
    pendingApproval: category.status !== "APPROVED",
    reason: category.reason,
    basedOn,
  };
}
