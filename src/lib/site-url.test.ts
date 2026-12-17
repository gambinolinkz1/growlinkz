import { describe, expect, it } from "vitest";

import { absoluteUrl, getSiteUrl } from "./site-url";

describe("getSiteUrl", () => {
  it("is always www.growlinkz.com in production", () => {
    expect(
      getSiteUrl({
        VERCEL_ENV: "production",
        NEXT_PUBLIC_APP_URL: "https://growlinkz.vercel.app",
        VERCEL_PROJECT_PRODUCTION_URL: "growlinkz.com",
      }).toString(),
    ).toBe("https://www.growlinkz.com/");
  });

  it("doesn't force it on a preview", () => {
    expect(
      getSiteUrl({
        VERCEL_ENV: "preview",
        NEXT_PUBLIC_APP_URL: "https://growlinkz-git-x.vercel.app",
      }).toString(),
    ).toBe("https://growlinkz-git-x.vercel.app/");
  });

  it("prefers NEXT_PUBLIC_APP_URL and keeps only the origin", () => {
    expect(
      getSiteUrl({
        NEXT_PUBLIC_APP_URL: "https://growlinkz.com/some/path",
        VERCEL_PROJECT_PRODUCTION_URL: "growlinkz.vercel.app",
        VERCEL_URL: "growlinkz-abc123.vercel.app",
      }).toString(),
    ).toBe("https://growlinkz.com/");
  });

  it("falls back to the Vercel production URL", () => {
    expect(
      getSiteUrl({
        VERCEL_PROJECT_PRODUCTION_URL: "growlinkz.vercel.app",
        VERCEL_URL: "growlinkz-abc123.vercel.app",
      }).toString(),
    ).toBe("https://growlinkz.vercel.app/");
  });

  it("falls back to the deployment URL on previews", () => {
    expect(
      getSiteUrl({ VERCEL_URL: "growlinkz-abc123.vercel.app" }).toString(),
    ).toBe("https://growlinkz-abc123.vercel.app/");
  });

  it("falls back to localhost when nothing is set", () => {
    expect(getSiteUrl({}).toString()).toBe("http://localhost:3000/");
  });

  it("skips empty and malformed values instead of throwing", () => {
    expect(
      getSiteUrl({
        NEXT_PUBLIC_APP_URL: "   ",
        VERCEL_PROJECT_PRODUCTION_URL: "https://",
        VERCEL_URL: "not a host",
      }).toString(),
    ).toBe("http://localhost:3000/");
  });

  it("adds https to a bare host in NEXT_PUBLIC_APP_URL", () => {
    expect(
      getSiteUrl({ NEXT_PUBLIC_APP_URL: "growlinkz.com" }).toString(),
    ).toBe("https://growlinkz.com/");
  });
});

describe("absoluteUrl", () => {
  it("joins a path onto the site origin", () => {
    expect(absoluteUrl("/sitemap.xml", { VERCEL_URL: "x.vercel.app" })).toBe(
      "https://x.vercel.app/sitemap.xml",
    );
  });
});
