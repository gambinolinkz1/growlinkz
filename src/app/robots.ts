import type { MetadataRoute } from "next";

import { siteUrl } from "@/lib/site-url";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/portal", "/api", "/sign-in", "/sign-up"],
    },
    sitemap: new URL("/sitemap.xml", siteUrl()).toString(),
  };
}
