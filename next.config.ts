import { withSentryConfig } from "@sentry/nextjs/config";
import type { NextConfig } from "next";

import { OLD_HOSTS, SITE_HOST } from "./src/config/site";

const nextConfig: NextConfig = {
  // Playwright and local checks load the dev server from 127.0.0.1.
  allowedDevOrigins: ["127.0.0.1"],
  cacheComponents: true,
  // Old addresses of the live site move to www for good, except /api: lead
  // forms, Paystack and Inngest post there and don't follow redirects.
  async redirects() {
    return OLD_HOSTS.map((host) => ({
      source: "/:path((?!api(?:/|$)).*)",
      has: [{ type: "host" as const, value: host.replaceAll(".", "\\.") }],
      destination: `https://${SITE_HOST}/:path`,
      permanent: true,
    }));
  },
  // Tracker links are private: keep every /start/track page out of search,
  // whatever its status.
  async headers() {
    return [
      {
        source: "/start/track/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
      {
        source: "/start/track",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ];
  },
  // The Codespaces proxy rewrites Origin to localhost:3000, which fails the
  // Server Actions origin check. Development only: never allow it when live.
  ...(process.env.NODE_ENV === "development" && process.env.CODESPACES
    ? {
        experimental: { serverActions: { allowedOrigins: ["localhost:3000"] } },
      }
    : {}),
  // Read from disk at runtime, so they must ship with the routes that use
  // them: lib/ai's Markdown prompts, and the fonts logo files are drawn with.
  outputFileTracingIncludes: {
    "/start": ["./src/lib/ai/prompts/**/*.md"],
    "/start/logo": ["./src/lib/ai/prompts/**/*.md"],
    "/start/track/*/logo": ["./src/lib/ai/prompts/**/*.md"],
    "/api/inngest": ["./public/logo-fonts/*.woff"],
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default withSentryConfig(nextConfig, {
  silent: true,
});
