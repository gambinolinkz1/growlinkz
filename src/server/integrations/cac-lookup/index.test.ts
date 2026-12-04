import { describe, expect, it } from "vitest";

import { getCacLookupProvider } from ".";

describe("getCacLookupProvider", () => {
  it("returns the mock provider and flags it as test data", () => {
    const provider = getCacLookupProvider("mock");
    expect(provider.id).toBe("mock");
    expect(provider.isMock).toBe(true);
  });

  it("refuses providers that aren't set up", () => {
    expect(() => getCacLookupProvider("dojah")).toThrow(/not set up yet/);
  });

  it("mock finds exact and similar names", async () => {
    const provider = getCacLookupProvider("mock");
    expect((await provider.searchName("nestwell homes ltd")).exactMatch).toBe(true);
    const similar = await provider.searchName("Keystone Realty Limited");
    expect(similar.exactMatch).toBe(false);
    expect(similar.similar).toHaveLength(2);
  });
});
