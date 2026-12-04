import { describe, expect, it } from "vitest";

import { hasAnalytics, readAnalyticsIds } from "./analytics-config";

describe("readAnalyticsIds", () => {
  it("accepts well-formed IDs", () => {
    expect(
      readAnalyticsIds({
        NEXT_PUBLIC_GA4_ID: " G-ABC123XYZ ",
        NEXT_PUBLIC_META_PIXEL_ID: "123456789012345",
      }),
    ).toEqual({ ga4Id: "G-ABC123XYZ", metaPixelId: "123456789012345" });
  });

  it("drops missing or malformed IDs so nothing unsafe reaches a script", () => {
    const ids = readAnalyticsIds({
      NEXT_PUBLIC_GA4_ID: "G-1');alert(1)//",
      NEXT_PUBLIC_META_PIXEL_ID: "",
    });
    expect(ids).toEqual({ ga4Id: undefined, metaPixelId: undefined });
    expect(hasAnalytics(ids)).toBe(false);
  });
});
