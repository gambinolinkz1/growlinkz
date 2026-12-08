import type { ScumlCategory } from "@/generated/prisma/client";
import type {
  ScumlCategoryOption,
  ScumlClassification,
} from "@/lib/ai/classify-scuml";

import type { BusinessType } from "./names-logic";

/** What the SCUML card shows. Guidance only: the lawyer confirms. */
export type ScumlResult = {
  status: ScumlClassification["status"];
  category: { name: string; pendingApproval: boolean } | null;
  reason: string;
  basedOn: string | null;
  followUpQuestion: string | null;
};

export type ScumlCategoryRow = Pick<
  ScumlCategory,
  "slug" | "name" | "requirement" | "keywords" | "reason" | "status"
>;

export const NO_CATEGORIES_RESULT: ScumlResult = {
  status: "maybe",
  category: null,
  reason:
    "We couldn’t check this automatically. Our lawyer will look at your business and tell you.",
  basedOn: null,
  followUpQuestion: null,
};

export function toCategoryOptions(
  rows: ScumlCategoryRow[],
): ScumlCategoryOption[] {
  return rows.map(({ slug, name, requirement, keywords }) => ({
    slug,
    name,
    requirement,
    keywords,
  }));
}

/** Adds the lawyer-approval flag from the table row to an AI classification. */
export function toScumlResult(
  classification: ScumlClassification,
  rows: ScumlCategoryRow[],
): ScumlResult {
  const row = rows.find((r) => r.slug === classification.category?.slug);
  return {
    status: classification.status,
    category: row
      ? { name: row.name, pendingApproval: row.status !== "APPROVED" }
      : null,
    reason: classification.reason,
    basedOn: classification.basedOn,
    followUpQuestion: classification.followUpQuestion,
  };
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Keyword fallback for when the AI classifier is unavailable. Like the AI,
 * it can only return categories from the table.
 */
export function matchScumlByKeywords(
  description: string,
  type: BusinessType,
  rows: ScumlCategoryRow[],
): ScumlResult {
  if (rows.length === 0) return NO_CATEGORIES_RESULT;

  const lower = ` ${description.toLowerCase()} `;
  const matches = rows
    .map((row) => {
      const phrase = row.keywords.find((keyword) =>
        new RegExp(`\\b${escapeRegExp(keyword.toLowerCase())}\\b`).test(lower),
      );
      return phrase ? { row, phrase } : null;
    })
    .filter((match) => match !== null);

  // Incorporated trustees (NGOs, churches) fall under the non-profit
  // category even when the description doesn't say so.
  if (matches.length === 0 && type === "TRUSTEE") {
    const nonProfit = rows.find((r) => r.slug === "non-profit");
    if (nonProfit) matches.push({ row: nonProfit, phrase: "" });
  }

  const best =
    matches.find((m) => m.row.requirement === "REQUIRED") ?? matches[0];
  if (!best) {
    return {
      status: "not_required",
      category: null,
      reason:
        "Nothing in your description matches a business type on our SCUML list.",
      basedOn: null,
      followUpQuestion: null,
    };
  }
  return {
    status: best.row.requirement === "REQUIRED" ? "required" : "maybe",
    category: {
      name: best.row.name,
      pendingApproval: best.row.status !== "APPROVED",
    },
    reason: best.row.reason,
    basedOn: best.phrase || null,
    followUpQuestion: null,
  };
}
