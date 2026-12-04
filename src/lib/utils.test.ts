import { describe, expect, it } from "vitest";

import { cn } from "./utils";

describe("cn", () => {
  it("merges class names", () => {
    expect(cn("rounded-lg", "rounded-full")).toBe("rounded-full");
  });
});
