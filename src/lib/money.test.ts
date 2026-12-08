import { describe, expect, it } from "vitest";

import { formatNaira, parseNaira } from "./money";

describe("formatNaira", () => {
  it("shows kobo only when there are any", () => {
    expect(formatNaira(3_500_000)).toBe("₦35,000");
    expect(formatNaira(185_050)).toBe("₦1,850.50");
    expect(formatNaira(0)).toBe("₦0");
  });
});

describe("parseNaira", () => {
  it("reads amounts into whole kobo", () => {
    expect(parseNaira("35,000")).toBe(3_500_000);
    expect(parseNaira(" ₦35000 ")).toBe(3_500_000);
    expect(parseNaira("19.99")).toBe(1_999);
    expect(parseNaira("1850.5")).toBe(185_050);
  });

  it.each(["", "abc", "-5", "1e5", "35,00", "1.234", "12 000"])(
    "rejects %j",
    (text) => expect(parseNaira(text)).toBeNull(),
  );
});
