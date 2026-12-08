type SiteUrlEnv = {
  NEXT_PUBLIC_APP_URL?: string;
  VERCEL_PROJECT_PRODUCTION_URL?: string;
  VERCEL_URL?: string;
};

const LOCALHOST = "http://localhost:3000";

// Read by full name so Next.js can inline NEXT_PUBLIC_APP_URL at build time.
function readEnv(): SiteUrlEnv {
  return {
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
 * sitemap and robots. Falls back through NEXT_PUBLIC_APP_URL →
 * VERCEL_PROJECT_PRODUCTION_URL → VERCEL_URL → localhost, so a missing or
 * malformed variable never breaks a build.
 */
export function getSiteUrl(env: SiteUrlEnv = readEnv()): URL {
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
