export type CacCompany = {
  name: string;
  /** RC or BN number, when the provider gives one. */
  rcNumber?: string;
};

export type CacNameSearchResult = {
  /** A registered business with this name or nearly this name. */
  match: CacCompany | null;
  /** Registered names close enough that CAC may reject ours. */
  similar: CacCompany[];
};

/**
 * A licensed source that searches CAC's register. CAC's own public search is
 * behind a bot challenge, so we never query it from the server.
 */
export interface CacProvider {
  readonly id: string;
  /** Throws when the register can't be reached. */
  searchName(name: string): Promise<CacNameSearchResult>;
}
