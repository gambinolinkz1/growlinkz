export type CacNameMatch = {
  name: string;
  /** e.g. "ACTIVE", "INACTIVE", as the provider reports it. */
  status?: string;
};

export type CacNameSearchResult = {
  /** A registered business with exactly this name exists. */
  exactMatch: boolean;
  /** Registered names that are close enough that CAC may reject ours. */
  similar: CacNameMatch[];
};

/**
 * A licensed KYB provider (Dojah or Prembly) that searches CAC's register.
 * Results are a pre-check only: CAC confirms a name when it is reserved.
 */
export interface CacLookupProvider {
  readonly id: string;
  /** True for test data that must never be shown as a real result. */
  readonly isMock: boolean;
  searchName(name: string): Promise<CacNameSearchResult>;
}
