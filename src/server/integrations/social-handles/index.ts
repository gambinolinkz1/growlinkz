export type HandleAvailability = {
  handle: string;
  available: boolean;
};

/** Instagram handle check. Uses an official or partner API only, never scraping. */
export interface HandleCheckProvider {
  readonly id: string;
  readonly isMock: boolean;
  checkInstagram(handle: string): Promise<HandleAvailability>;
}

const TAKEN = new Set(["nestwell", "zenith"]);

export const mockHandleCheckProvider: HandleCheckProvider = {
  id: "mock",
  isMock: true,
  async checkInstagram(handle) {
    return { handle, available: !TAKEN.has(handle) };
  },
};

export function getHandleCheckProvider(): HandleCheckProvider {
  return mockHandleCheckProvider;
}
