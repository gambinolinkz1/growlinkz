import "server-only";

import type { z } from "zod";

import type {
  nameCheckSchema,
  nameIdeasSchema,
} from "@/lib/validation/name-check";
import { getCacLookupProvider } from "@/server/integrations/cac-lookup";
import { getDomainCheckProvider } from "@/server/integrations/domains";
import { getHandleCheckProvider } from "@/server/integrations/social-handles";
import {
  checkName,
  suggestNames,
  type NameCheckDeps,
  type NameCheckResult,
  type Verdict,
} from "@/server/services/names-logic";
import { classifyScuml, type ScumlResult } from "@/server/services/scuml-logic";
import { listScumlCategories } from "@/server/services/scuml";

function deps(): NameCheckDeps {
  return {
    cac: getCacLookupProvider(),
    domains: getDomainCheckProvider(),
    handles: getHandleCheckProvider(),
  };
}

function usesTestData(d: NameCheckDeps) {
  return d.cac.isMock || d.domains.isMock || d.handles.isMock;
}

export type NameCheckReport = {
  first: NameCheckResult;
  backup: NameCheckResult;
  scuml: ScumlResult;
  usesTestData: boolean;
};

export async function runNameCheck(
  input: z.infer<typeof nameCheckSchema>,
): Promise<NameCheckReport> {
  const d = deps();
  const [first, backup, categories] = await Promise.all([
    checkName(d, input.first, input.type),
    checkName(d, input.backup, input.type),
    listScumlCategories(),
  ]);
  return {
    first,
    backup,
    scuml: classifyScuml(input.description, input.type, categories),
    usesTestData: usesTestData(d),
  };
}

export type NameIdeaResult = { name: string; why: string; verdict: Verdict };

export async function getNameIdeas(
  input: z.infer<typeof nameIdeasSchema>,
): Promise<{ ideas: NameIdeaResult[]; usesTestData: boolean }> {
  const d = deps();
  const ideas = suggestNames(input.description, input.feels, input.type);
  const checked = await Promise.all(
    ideas.map(async (idea) => {
      const cac = await d.cac.searchName(idea.name);
      const verdict: Verdict = cac.exactMatch
        ? "taken"
        : cac.similar.length > 0
          ? "risky"
          : "clear";
      return { ...idea, verdict };
    }),
  );
  return { ideas: checked, usesTestData: usesTestData(d) };
}
