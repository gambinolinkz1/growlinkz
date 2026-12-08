import { describe, expect, it, vi } from "vitest";

import { mockCacProvider } from "@/server/integrations/cac/mock";
import type { DomainStatus } from "@/server/integrations/domains";

import { checkName, domainTile, type NameCheckDeps } from "./check-name";

function deps(overrides: Partial<NameCheckDeps> = {}): NameCheckDeps {
  return {
    cac: null,
    lookupDomain: async () => "unregistered",
    restrictedWords: ["federal"],
    onCacError: vi.fn(),
    ...overrides,
  };
}

describe("checkName with rules only", () => {
  it("says CAC hasn't been checked, never that the name is available", async () => {
    const result = await checkName(deps(), "Crestgate Homes Limited", "LTD");
    expect(result.verdict).toBe("rules-passed");
    expect(result.checks[0].value).toBe("Not checked yet");
    expect(result.detail).toContain(
      "We haven’t checked CAC yet. Our lawyer confirms after you order.",
    );
    expect(JSON.stringify(result)).not.toMatch(/available|no clash/i);
  });

  it("flags a name that breaks the rules", async () => {
    const result = await checkName(deps(), "Federal Homes", "LTD");
    expect(result.verdict).toBe("needs-attention");
    expect(result.detail).toMatch(/must end.*restricted word/);
  });

  it("only links to the Instagram handle", async () => {
    const result = await checkName(deps(), "Crestgate Homes Limited", "LTD");
    expect(result.checks[2]).toMatchObject({
      value: "@crestgate",
      note: "Not checked · open to see",
      href: "https://www.instagram.com/crestgate/",
    });
  });

  it("looks up no domain when there is nothing to build one from", async () => {
    const lookupDomain = vi.fn();
    const result = await checkName(
      deps({ lookupDomain }),
      "Ventures Limited",
      "LTD",
    );
    expect(lookupDomain).not.toHaveBeenCalled();
    expect(result.checks[2].href).toBeUndefined();
  });
});

describe("checkName with a CAC provider", () => {
  const cac = mockCacProvider;

  it("names the registered company and its RC number", async () => {
    const result = await checkName(
      deps({ cac }),
      "Nestwell Homes Limited",
      "LTD",
    );
    expect(result.verdict).toBe("taken");
    expect(result.detail).toContain(
      "Taken — already registered as Nestwell Homes Limited, RC 0000001.",
    );
  });

  it("lists at most five similar names", async () => {
    const result = await checkName(
      deps({ cac }),
      "Keystone Homes Limited",
      "LTD",
    );
    expect(result.verdict).toBe("similar");
    expect(result.detail.match(/Keystone Sample/g)).toHaveLength(5);
  });

  it("says no clash was found, pending the lawyer", async () => {
    const result = await checkName(
      deps({ cac }),
      "Crestgate Homes Limited",
      "LTD",
    );
    expect(result.detail).toContain(
      "No clash found — our lawyer confirms with CAC after you order.",
    );
  });

  it("doesn't ask CAC about a name that fails the rules", async () => {
    const searchName = vi.fn();
    await checkName(
      deps({ cac: { id: "spy", searchName } }),
      "Crestgate Homes",
      "LTD",
    );
    expect(searchName).not.toHaveBeenCalled();
  });

  it("reports an outage without failing the check", async () => {
    const onCacError = vi.fn();
    const searchName = vi.fn().mockRejectedValue(new Error("timeout"));
    const result = await checkName(
      deps({ cac: { id: "down", searchName }, onCacError }),
      "Crestgate Homes Limited",
      "LTD",
    );
    expect(result.checks[0].value).toBe("Couldn’t reach CAC");
    expect(onCacError).toHaveBeenCalledOnce();
  });
});

describe("domainTile", () => {
  it.each<[DomainStatus, DomainStatus, string, string]>([
    ["unregistered", "registered", "a.com.ng", "Not registered · .com taken"],
    ["registered", "unregistered", "a.com", "Not registered · .com.ng taken"],
    ["registered", "registered", "a.com.ng", "Taken · .com taken"],
    [
      "unknown",
      "unregistered",
      "a.com",
      "Not registered · .com.ng couldn’t check",
    ],
    ["unknown", "registered", "a.com.ng", "Couldn’t check · .com taken"],
    ["unknown", "unknown", "Couldn’t check", "a.com.ng and .com"],
  ])(".com.ng %s, .com %s", (comNg, com, value, note) => {
    expect(domainTile("a", comNg, com)).toMatchObject({ value, note });
  });
});
