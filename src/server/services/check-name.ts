import type { CacProvider } from "@/server/integrations/cac/types";
import type { DomainLookup, DomainStatus } from "@/server/integrations/domains";

import {
  checkRules,
  nameStem,
  type BusinessType,
  type RulesResult,
} from "./names-logic";

/** There is no "available": only CAC can say that, at reservation. */
export type Verdict = "rules-passed" | "needs-attention" | "similar" | "taken";
export type Tone = "good" | "warn" | "bad" | "neutral";

export type CheckTile = {
  label: string;
  value: string;
  note: string;
  tone: Tone;
  /** Opens in a new tab. */
  href?: string;
};

export type NameCheckResult = {
  name: string;
  verdict: Verdict;
  rules: RulesResult;
  checks: CheckTile[];
  detail: string;
};

export type NameCheckDeps = {
  /** null = rules only: the lawyer checks CAC after the order. */
  cac: CacProvider | null;
  lookupDomain: DomainLookup;
  restrictedWords: string[];
  onCacError: (error: unknown) => void;
};

type CacOutcome = { tile: CheckTile; detail: string; verdict?: Verdict };

const MAX_SIMILAR = 5;

const cacTile = (value: string, note: string, tone: Tone): CheckTile => ({
  label: "CAC register",
  value,
  note,
  tone,
});

async function checkCac(
  deps: NameCheckDeps,
  name: string,
  rules: RulesResult,
): Promise<CacOutcome> {
  if (!deps.cac) {
    return {
      tile: cacTile("Not checked yet", "Our lawyer confirms", "neutral"),
      detail:
        "We haven’t checked CAC yet. Our lawyer confirms after you order.",
    };
  }
  if (!rules.passed) {
    return {
      tile: cacTile("Not checked", "Fix the name first", "neutral"),
      detail: "We’ll check CAC once the name follows the rules.",
    };
  }
  try {
    const { match, similar } = await deps.cac.searchName(name);
    if (match) {
      const rc = match.rcNumber ? `, RC ${match.rcNumber}` : "";
      return {
        tile: cacTile("Taken", "Already registered", "bad"),
        detail: `Taken — already registered as ${match.name}${rc}.`,
        verdict: "taken",
      };
    }
    if (similar.length > 0) {
      const names = similar.slice(0, MAX_SIMILAR).map((s) => s.name);
      return {
        tile: cacTile("Similar names exist", "CAC may reject it", "warn"),
        detail: `Similar names exist: ${names.join("; ")}.`,
        verdict: "similar",
      };
    }
    return {
      tile: cacTile("No clash found", "Our lawyer confirms", "good"),
      detail: "No clash found — our lawyer confirms with CAC after you order.",
    };
  } catch (error) {
    deps.onCacError(error);
    return {
      tile: cacTile(
        "Couldn’t reach CAC",
        "Search it yourself below",
        "neutral",
      ),
      detail: "Couldn’t reach CAC. Our lawyer confirms after you order.",
    };
  }
}

const STATUS_TEXT: Record<DomainStatus, string> = {
  registered: "taken",
  unregistered: "not registered",
  unknown: "couldn’t check",
};

/** Leads with .com.ng, or .com when that is the more useful answer. */
export function domainTile(
  stem: string,
  comNg: DomainStatus,
  com: DomainStatus,
): CheckTile {
  const label = "Domain";
  if (!stem || (comNg === "unknown" && com === "unknown")) {
    return {
      label,
      value: "Couldn’t check",
      note: stem ? `${stem}.com.ng and .com` : "No domain to suggest",
      tone: "neutral",
    };
  }
  const leadWithCom = comNg !== "unregistered" && com === "unregistered";
  const [lead, leadStatus, other, otherStatus] = leadWithCom
    ? [".com", com, ".com.ng", comNg]
    : [".com.ng", comNg, ".com", com];
  const text = STATUS_TEXT[leadStatus];
  return {
    label,
    value: `${stem}${lead}`,
    note: `${text[0].toUpperCase()}${text.slice(1)} · ${other} ${STATUS_TEXT[otherStatus]}`,
    tone:
      leadStatus === "unregistered"
        ? "good"
        : leadStatus === "registered"
          ? "warn"
          : "neutral",
  };
}

async function checkDomain(deps: NameCheckDeps, stem: string) {
  if (!stem) return domainTile(stem, "unknown", "unknown");
  // In parallel, so a slow .ng registry never delays or hides .com.
  const [comNg, com] = await Promise.all([
    deps.lookupDomain(`${stem}.com.ng`),
    deps.lookupDomain(`${stem}.com`),
  ]);
  return domainTile(stem, comNg, com);
}

/** A link only: we never request Instagram ourselves. */
function instagramTile(stem: string): CheckTile {
  if (!stem) {
    return {
      label: "Instagram",
      value: "—",
      note: "No handle to suggest",
      tone: "neutral",
    };
  }
  return {
    label: "Instagram",
    value: `@${stem}`,
    note: "Not checked · open to see",
    tone: "neutral",
    href: `https://www.instagram.com/${stem}/`,
  };
}

/** Rules first; CAC is only asked about names that pass them. */
export async function checkName(
  deps: NameCheckDeps,
  name: string,
  type: BusinessType,
): Promise<NameCheckResult> {
  const stem = nameStem(name);
  const rules = checkRules(name, type, deps.restrictedWords);
  const [cac, domain] = await Promise.all([
    checkCac(deps, name, rules),
    checkDomain(deps, stem),
  ]);
  const rulesText = rules.passed
    ? ["Follows our naming rules."]
    : rules.issues.map((issue) => issue.message);

  return {
    name,
    verdict: rules.passed ? (cac.verdict ?? "rules-passed") : "needs-attention",
    rules,
    checks: [cac.tile, domain, instagramTile(stem)],
    detail: [...rulesText, cac.detail].join(" "),
  };
}
