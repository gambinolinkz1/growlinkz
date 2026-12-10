import { withSentryConfig } from "@sentry/nextjs/config";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Playwright and local checks load the dev server from 127.0.0.1.
  allowedDevOrigins: ["127.0.0.1"],
  cacheComponents: true,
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
  // lib/ai reads its Markdown prompts at runtime; ship them with /start.
  outputFileTracingIncludes: {
    "/start": ["./src/lib/ai/prompts/**/*.md"],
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
