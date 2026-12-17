import { SITE_ORIGIN } from "@/config/site";

type SiteUrlEnv = {
  VERCEL_ENV?: string;
  NEXT_PUBLIC_APP_URL?: string;
  VERCEL_PROJECT_PRODUCTION_URL?: string;
  VERCEL_URL?: string;
};

const LOCALHOST = "http://localhost:3000";

// Read by full name so Next.js can inline NEXT_PUBLIC_APP_URL at build time.
function readEnv(): SiteUrlEnv {
  return {
    VERCEL_ENV: process.env.VERCEL_ENV,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
    VERCEL_PROJECT_PRODUCTION_URL: process.env.VERCEL_PROJECT_PRODUCTION_URL,
    VERCEL_URL: process.env.VERCEL_URL,
  };
}

function toUrl(value: string | undefined): URL | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  // Vercel's system variables are bare hosts ("growlinkz.vercel.app").
  const withScheme = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  try {
    const url = new URL(withScheme);
    return url.hostname ? new URL(url.origin) : null;
  } catch {
    return null;
  }
}

/**
 * Absolute site origin for metadataBase, canonical URLs, the OG image,
 * sitemap, robots, emails and snippets. Production is always SITE_ORIGIN, so
 * a leftover variable can't send people to an old address. Elsewhere it falls
 * back through NEXT_PUBLIC_APP_URL → VERCEL_PROJECT_PRODUCTION_URL →
 * VERCEL_URL → localhost, so a missing or malformed variable never breaks a
 * build.
 */
export function getSiteUrl(env: SiteUrlEnv = readEnv()): URL {
  if (env.VERCEL_ENV === "production") return new URL(SITE_ORIGIN);
  return (
    toUrl(env.NEXT_PUBLIC_APP_URL) ??
    toUrl(env.VERCEL_PROJECT_PRODUCTION_URL) ??
    toUrl(env.VERCEL_URL) ??
    new URL(LOCALHOST)
  );
}

/** Absolute URL for a path on this site, e.g. absoluteUrl("/sitemap.xml"). */
export function absoluteUrl(path: string, env?: SiteUrlEnv) {
  return new URL(path, getSiteUrl(env)).toString();
}
