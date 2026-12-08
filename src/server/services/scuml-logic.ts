import type { ScumlCategory } from "@/generated/prisma/client";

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
 * Endings a keyword may take. Short words get only the safe ones: "car" must
 * not match "care" or "caring", nor "land" match "landing".
 */
function wordPattern(word: string) {
  const plural = /[^aeiou]y$/.test(word)
    ? `${word.slice(0, -1)}(?:y|ies)`
    : /(?:[sxz]|ch|sh)$/.test(word)
      ? `${word}(?:es)?`
      : `${word}s?`;
  const forms = [plural, `${word}(?:als?|ation|yers?)`];
  if (word.length >= 5) {
    // consult → consultant, audit → auditor, jewel → jewellery, lease → leasing
    forms.push(`${word}(?:ing|ers?|ors?|ants?|ancy|ry|lers?|lery)`);
    if (word.endsWith("e")) forms.push(`${word.slice(0, -1)}ing`);
  }
  return `(?:${forms.join("|")})`;
}

/** Whole words, any case; "non-profit" also finds "nonprofit", "non profit". */
function keywordRegExp(keyword: string) {
  const words = keyword.toLowerCase().match(/[\p{L}\p{N}]+/gu);
  if (!words) return null;
  const last = wordPattern(words[words.length - 1]);
  const pattern = [...words.slice(0, -1), last].join("[\\s-]*");
  return new RegExp(`(?<![\\p{L}\\p{N}])${pattern}(?![\\p{L}\\p{N}])`, "giu");
}

/** Where a category's keywords appear: position → matched words. */
function findHits(description: string, keywords: string[]) {
  const hits = new Map<number, string>();
  for (const keyword of keywords) {
    const pattern = keywordRegExp(keyword);
    if (!pattern) continue;
    for (const match of description.matchAll(pattern)) {
      hits.set(match.index, match[0]);
    }
  }
  return hits;
}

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
