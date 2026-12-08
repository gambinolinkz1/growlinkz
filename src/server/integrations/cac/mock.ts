import type { CacCompany, CacProvider } from "./types";

// Test data only: no CAC_PROVIDER value selects this.
const REGISTERED: CacCompany[] = [
  { name: "Nestwell Homes Limited", rcNumber: "0000001" },
];
const SIMILAR: Record<string, CacCompany[]> = {
  keystone: [1, 2, 3, 4, 5, 6].map((n) => ({
    name: `Keystone Sample ${n} Limited`,
  })),
};

const normalize = (name: string) =>
  name
    .toLowerCase()
    .replace(/\b(limited|ltd)\b/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

export const mockCacProvider: CacProvider = {
  id: "mock",
  async searchName(name) {
    const target = normalize(name);
    return {
      match: REGISTERED.find((r) => normalize(r.name) === target) ?? null,
      similar: SIMILAR[target.split(" ")[0] ?? ""] ?? [],
    };
  },
};
