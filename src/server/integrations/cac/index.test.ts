import { describe, expect, it } from "vitest";

import { IntegrationError } from "@/server/errors";

import { getCacProvider } from ".";

describe("getCacProvider", () => {
  it.each(["rules", "", " RULES ", "mock", "cac-public", "typo"])(
    "checks rules only for %j",
    (value) => {
      expect(getCacProvider(value)).toBeNull();
    },
  );

  it.each(["dojah", "prembly"])("has only a stub for %s", async (id) => {
    const provider = getCacProvider(id);
    expect(provider?.id).toBe(id);
    await expect(provider?.searchName("Any Name")).rejects.toBeInstanceOf(
      IntegrationError,
    );
  });
});
