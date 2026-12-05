import type { CacLookupProvider, CacNameSearchResult } from "./types";

// Deterministic test data so the flow can be built and tested before a
// Dojah or Prembly key exists. Matches the design canvas examples.
const REGISTERED = ["Nestwell Homes Limited", "Greenfield Foods Limited"];
const SIMILAR: Record<string, string[]> = {
  keystone: ["Keystone Bank Limited", "Keystone Abodes Nigeria Limited"],
  zenith: ["Zenith Bank Plc", "Zenith Homes Limited"],
};

const normalize = (name: string) =>
  name
    .toLowerCase()
    .replace(/\b(limited|ltd|plc|enterprises?|ventures?)\b/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

export const mockCacLookupProvider: CacLookupProvider = {
  id: "mock",
  isMock: true,
  async searchName(name): Promise<CacNameSearchResult> {
    const target = normalize(name);
    const exactMatch = REGISTERED.some((r) => normalize(r) === target);
    const firstWord = target.split(" ")[0] ?? "";
    const similar = (SIMILAR[firstWord] ?? []).map((n) => ({
      name: n,
      status: "ACTIVE",
    }));
    return { exactMatch, similar };
  },
};
