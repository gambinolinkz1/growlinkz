import type { CacLookupProvider } from "@/server/integrations/cac-lookup/types";
import type { DomainCheckProvider } from "@/server/integrations/domains";
import type { HandleCheckProvider } from "@/server/integrations/social-handles";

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
export type Tone = "good" | "warn" | "bad";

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
  handles: HandleCheckProvider;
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
  const [cac, comNg, handle] = await Promise.all([
    deps.cac.searchName(name),
    deps.domains.check(`${stem}.com.ng`),
    deps.handles.checkInstagram(stem),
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

  const handleCheck: NameCheck = handle.available
    ? {
        label: "Instagram",
        value: `@${handle.handle}`,
        note: "Available",
        tone: "good",
      }
    : {
        label: "Instagram",
        value: `@${handle.handle}`,
        note: "Taken",
        tone: "warn",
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

// --- Name ideas -----------------------------------------------------------

export const FEELS = [
  "Premium",
  "Trustworthy",
  "Modern",
  "Local",
  "Friendly",
] as const;
export type Feel = (typeof FEELS)[number];

const FEEL_WORDS: Record<Feel, { words: string[]; why: string }> = {
  Premium: {
    words: ["Crestgate", "Regalia", "Summitview", "Sterling"],
    why: "strong and premium",
  },
  Trustworthy: {
    words: ["Keystone", "Anchorpoint", "Truecore", "Bedrock"],
    why: "solid and trustworthy",
  },
  Modern: {
    words: ["Novaline", "Vertex", "Lumen", "Axisworks"],
    why: "clean and modern",
  },
  Local: { words: [], why: "local and memorable" },
  Friendly: {
    words: ["Nestwell", "Havenly", "Kindred", "Brightway"],
    why: "warm and friendly",
  },
};

const PLACES = [
  "lekki",
  "ajah",
  "yaba",
  "ikeja",
  "ikoyi",
  "surulere",
  "lagos",
  "abuja",
  "ibadan",
  "festac",
  "magodo",
  "gbagada",
];

const INDUSTRIES: { match: RegExp; nouns: string[] }[] = [
  {
    match:
      /\b(home|homes|house|apartment|apartments|property|properties|real estate|rent|land)\b/,
    nouns: ["Homes", "Properties", "Realty"],
  },
  {
    match:
      /\b(food|foods|restaurant|catering|kitchen|bakery|cake|cakes|drinks)\b/,
    nouns: ["Foods", "Kitchen", "Eats"],
  },
  {
    match: /\b(fashion|clothing|clothes|wear|tailor|fabric|shoes|bags)\b/,
    nouns: ["Styles", "Wears", "Couture"],
  },
  {
    match: /\b(software|tech|app|apps|website|digital|it)\b/,
    nouns: ["Technologies", "Labs", "Digital"],
  },
  {
    match: /\b(salon|hair|beauty|skin|spa|makeup|nails)\b/,
    nouns: ["Beauty", "Studio", "Glow"],
  },
  {
    match: /\b(logistics|delivery|dispatch|haulage|shipping|courier)\b/,
    nouns: ["Logistics", "Express", "Movers"],
  },
  {
    match: /\b(school|tutor|tutoring|education|training|lessons)\b/,
    nouns: ["Academy", "Learning", "Scholars"],
  },
];

const capitalize = (word: string) =>
  word.charAt(0).toUpperCase() + word.slice(1);

export type NameIdea = { name: string; why: string };

/** Rule-based ideas from the description and chosen feels (no AI yet). */
export function suggestNames(
  description: string,
  feels: Feel[],
  type: BusinessType,
  limit = 5,
): NameIdea[] {
  const lower = description.toLowerCase();
  const nouns = INDUSTRIES.find((industry) => industry.match.test(lower))
    ?.nouns ?? ["Ventures", "Solutions", "Hub"];
  const suffix =
    type === "LTD" ? " Limited" : type === "TRUSTEE" ? " Foundation" : "";
  const chosen =
    feels.length > 0 ? feels : (["Premium", "Trustworthy", "Modern"] as Feel[]);

  const place = PLACES.find((p) => new RegExp(`\\b${p}\\b`).test(lower));
  const pool: { stem: string; why: string }[] = [];
  for (let i = 0; i < 4; i++) {
    for (const feel of chosen) {
      if (feel === "Local") {
        if (place && i < 2) {
          pool.push({
            stem: capitalize(place) + (i === 0 ? "vue" : "gate"),
            why: `${capitalize(place)} in the name; ${FEEL_WORDS.Local.why}`,
          });
        }
        continue;
      }
      const word = FEEL_WORDS[feel].words[i];
      if (word) pool.push({ stem: word, why: FEEL_WORDS[feel].why });
    }
  }

  const ideas: NameIdea[] = [];
  const seen = new Set<string>();
  pool.forEach((entry, index) => {
    const name = `${entry.stem} ${nouns[index % nouns.length]}${suffix}`;
    if (!seen.has(name) && ideas.length < limit) {
      seen.add(name);
      ideas.push({ name, why: capitalize(entry.why) });
    }
  });
  return ideas;
}
