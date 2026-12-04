import type { ScumlCategory } from "@/generated/prisma/client";

import type { BusinessType } from "./names-logic";

export type ScumlResult =
  | {
      status: "required" | "may-be-required";
      category: { name: string; reason: string; pendingApproval: boolean };
      matchedPhrase: string;
    }
  | { status: "not-required" };

type Category = Pick<
  ScumlCategory,
  "slug" | "name" | "requirement" | "keywords" | "reason" | "status"
>;

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Matches a business description to the SCUML category list from the
 * database. It can only return categories on that list (never invents one).
 */
export function classifyScuml(
  description: string,
  type: BusinessType,
  categories: Category[],
): ScumlResult {
  const lower = ` ${description.toLowerCase()} `;
  const matches = categories
    .map((category) => {
      const phrase = category.keywords.find((keyword) =>
        new RegExp(`\\b${escapeRegExp(keyword.toLowerCase())}\\b`).test(lower),
      );
      return phrase ? { category, phrase } : null;
    })
    .filter((match) => match !== null);

  // Incorporated trustees (NGOs, churches) fall under the non-profit
  // category even when the description doesn't say so.
  if (matches.length === 0 && type === "TRUSTEE") {
    const nonProfit = categories.find((c) => c.slug === "non-profit");
    if (nonProfit)
      matches.push({ category: nonProfit, phrase: "incorporated trustee" });
  }

  const best =
    matches.find((m) => m.category.requirement === "REQUIRED") ?? matches[0];
  if (!best) return { status: "not-required" };

  return {
    status:
      best.category.requirement === "REQUIRED" ? "required" : "may-be-required",
    category: {
      name: best.category.name,
      reason: best.category.reason,
      pendingApproval: best.category.status !== "APPROVED",
    },
    matchedPhrase: best.phrase,
  };
}
