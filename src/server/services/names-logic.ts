export const BUSINESS_TYPES = {
  BUSINESS_NAME: "Business name (sole proprietor)",
  LTD: "Private limited company (Ltd)",
  TRUSTEE: "Incorporated trustee (NGO, church)",
} as const;
export type BusinessType = keyof typeof BUSINESS_TYPES;

const SUFFIXES = /\b(limited|ltd|plc|enterprises?|ventures?|foundation)\b/gi;

/** "Crestgate Homes Limited" → "crestgate" (used for domain and handle). */
export function nameStem(name: string) {
  const words = name
    .replace(SUFFIXES, "")
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .split(/\s+/)
    .filter(Boolean);
  return words[0] ?? "";
}

// --- Naming rules ----------------------------------------------------------

export type RuleIssue = {
  rule: "ending" | "one-word" | "restricted-word";
  message: string;
};

/** Saved on NameCheck.rulesResult for each name. */
export type RulesResult = { passed: boolean; issues: RuleIssue[] };

export function findRestrictedWords(name: string, restricted: string[]) {
  const words = name.toLowerCase().split(/[^\p{L}\p{N}]+/u);
  return restricted.filter((word) => words.includes(word.toLowerCase()));
}

/** Problems with the name's ending for the chosen business type. */
export function suffixIssue(name: string, type: BusinessType): string | null {
  const trimmed = name.trim();
  if (type === "LTD") {
    return /[\p{L}\p{N}].*\s(limited|ltd)\.?$/iu.test(trimmed)
      ? null
      : "A private company name must end with “Limited” or “Ltd”.";
  }
  return /\b(limited|ltd)\b/i.test(trimmed)
    ? "Only a limited company can use “Limited” or “Ltd” in its name."
    : null;
}

function isOneWord(name: string) {
  return name.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length < 2;
}

/** Our own naming rules. Passing them says nothing about CAC's register. */
export function checkRules(
  name: string,
  type: BusinessType,
  restrictedWords: string[],
): RulesResult {
  const issues: RuleIssue[] = [];
  const ending = suffixIssue(name, type);
  if (ending) issues.push({ rule: "ending", message: ending });
  if (type === "BUSINESS_NAME" && isOneWord(name)) {
    issues.push({
      rule: "one-word",
      message:
        "A business name needs more than one word, e.g. add what you do.",
    });
  }
  const found = findRestrictedWords(name, restrictedWords);
  if (found.length > 0) {
    issues.push({
      rule: "restricted-word",
      message: `“${found.join("”, “")}” ${found.length === 1 ? "is a restricted word" : "are restricted words"} and may need approval.`,
    });
  }
  return { passed: issues.length === 0, issues };
}

// --- Name ideas (drafted by lib/ai/suggest-name-ideas) ---------------------

export const FEELS = [
  "Premium",
  "Trustworthy",
  "Modern",
  "Local",
  "Friendly",
] as const;
export type Feel = (typeof FEELS)[number];

/** The word an idea must end with for this business type, if any. */
export function requiredEnding(type: BusinessType) {
  return type === "LTD" ? "Limited" : null;
}

const NAME_PATTERN = /^[\p{L}\p{N}][\p{L}\p{N} &'’.,()-]*$/u;

/** Why an AI name idea breaks our naming rules, or null if it's fine. */
export function ideaNameProblem(
  name: string,
  type: BusinessType,
  restrictedWords: string[],
): string | null {
  if (name.length < 3 || name.length > 120 || !NAME_PATTERN.test(name)) {
    return "Use 3–120 letters, numbers and simple punctuation.";
  }
  return checkRules(name, type, restrictedWords).issues[0]?.message ?? null;
}
