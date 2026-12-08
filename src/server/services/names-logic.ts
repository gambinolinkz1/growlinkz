import type { CacLookupProvider } from "@/server/integrations/cac-lookup/types";
import type { DomainCheckProvider } from "@/server/integrations/domains";

export const BUSINESS_TYPES = {
  BUSINESS_NAME: "Business name (sole proprietor)",
  LTD: "Private limited company (Ltd)",
  TRUSTEE: "Incorporated trustee (NGO, church)",
} as const;
export type BusinessType = keyof typeof BUSINESS_TYPES;

// PLACEHOLDER pending lawyer approval: words CAC restricts or that need
// consent. Replace with the lawyer's list (docs/progress.md, Phase 1b).
export const RESTRICTED_WORDS = [
  "federal",
  "national",
  "government",
  "nigeria",
  "nigerian",
  "state",
  "bank",
  "insurance",
  "assurance",
  "cooperative",
  "university",
  "chamber",
  "trust",
];

export type Verdict = "clear" | "risky" | "taken";
export type Tone = "good" | "warn" | "bad" | "neutral";

export type NameCheck = {
  label: string;
  value: string;
  note: string;
  tone: Tone;
};

export type NameCheckResult = {
  name: string;
  verdict: Verdict;
  checks: NameCheck[];
  detail: string;
};

export type NameCheckDeps = {
  cac: CacLookupProvider;
  domains: DomainCheckProvider;
};

const SUFFIXES = /\b(limited|ltd|plc|enterprises?|ventures?|foundation)\b/gi;

/** "Crestgate Homes Limited" → "crestgate" (used for domain and handle). */
export function nameStem(name: string) {
  const words = name
    .replace(SUFFIXES, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .split(/\s+/)
    .filter(Boolean);
  return words[0] ?? "";
}

export function findRestrictedWords(name: string) {
  const words = name.toLowerCase().split(/[^a-z]+/);
  return RESTRICTED_WORDS.filter((word) => words.includes(word));
}

/** Problems with the name's ending for the chosen business type. */
export function suffixIssue(name: string, type: BusinessType): string | null {
  const lower = name.toLowerCase();
  const hasLimited = /\b(limited|ltd)\.?$/.test(lower.trim());
  if (type === "LTD" && !hasLimited) {
    return "A private company name must end with “Limited” or “Ltd”.";
  }
  if (type !== "LTD" && /\b(limited|ltd)\b/.test(lower)) {
    return "Only a limited company can use “Limited” or “Ltd” in its name.";
  }
  return null;
}

export async function checkName(
  deps: NameCheckDeps,
  name: string,
  type: BusinessType,
): Promise<NameCheckResult> {
  const stem = nameStem(name);
  const [cac, comNg] = await Promise.all([
    deps.cac.searchName(name),
    deps.domains.check(`${stem}.com.ng`),
  ]);
  const com = comNg.available ? null : await deps.domains.check(`${stem}.com`);

  const restricted = findRestrictedWords(name);
  const suffix = suffixIssue(name, type);
  const similarCount = cac.similar.length;

  const cacCheck: NameCheck = cac.exactMatch
    ? {
        label: "CAC pre-check",
        value: "Registered",
        note: "Exact match",
        tone: "bad",
      }
    : similarCount > 0
      ? {
          label: "CAC pre-check",
          value: `${similarCount} similar`,
          note: "Possible conflict",
          tone: "warn",
        }
      : {
          label: "CAC pre-check",
          value: "No match",
          note: "0 similar names",
          tone: "good",
        };

  const domainCheck: NameCheck = comNg.available
    ? { label: "Domain", value: comNg.domain, note: "Available", tone: "good" }
    : com?.available
      ? {
          label: "Domain",
          value: com.domain,
          note: ".com.ng taken · .com free",
          tone: "warn",
        }
      : { label: "Domain", value: comNg.domain, note: "Taken", tone: "warn" };

  // No official source for Instagram handles yet, so we only suggest one.
  const handleCheck: NameCheck = {
    label: "Instagram",
    value: `@${stem}`,
    note: "Not verified",
    tone: "neutral",
  };

  const notes: string[] = [];
  let verdict: Verdict = "clear";
  if (cac.exactMatch) {
    verdict = "taken";
    notes.push("A business with this exact name is already registered.");
  } else if (similarCount > 0) {
    verdict = "risky";
    notes.push(
      `${similarCount} registered ${similarCount === 1 ? "business has" : "businesses have"} similar names. CAC may reject it, so keep a strong backup.`,
    );
  } else {
    notes.push(
      "No registered business with this exact or a very similar name.",
    );
  }
  if (restricted.length > 0) {
    if (verdict === "clear") verdict = "risky";
    notes.push(
      `“${restricted.join("”, “")}” ${restricted.length === 1 ? "is a restricted word" : "are restricted words"} and may need approval.`,
    );
  } else {
    notes.push("No restricted words.");
  }
  if (suffix) {
    if (verdict === "clear") verdict = "risky";
    notes.push(suffix);
  }

  return {
    name,
    verdict,
    checks: [cacCheck, domainCheck, handleCheck],
    detail: notes.join(" "),
  };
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
): string | null {
  if (name.length < 3 || name.length > 120 || !NAME_PATTERN.test(name)) {
    return "Use 3–120 letters, numbers and simple punctuation.";
  }
  const restricted = findRestrictedWords(name);
  if (restricted.length > 0) {
    return `“${restricted[0]}” is a restricted word.`;
  }
  return suffixIssue(name, type);
}
