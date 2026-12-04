export type DomainAvailability = {
  domain: string;
  available: boolean;
};

export interface DomainCheckProvider {
  readonly id: string;
  readonly isMock: boolean;
  check(domain: string): Promise<DomainAvailability>;
}

const TAKEN = new Set(["keystone.com", "keystone.com.ng", "nestwell.com.ng"]);

export const mockDomainCheckProvider: DomainCheckProvider = {
  id: "mock",
  isMock: true,
  async check(domain) {
    return { domain, available: !TAKEN.has(domain) };
  },
};

export function getDomainCheckProvider(): DomainCheckProvider {
  return mockDomainCheckProvider;
}
