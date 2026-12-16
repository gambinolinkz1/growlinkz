/** "verityhomes.ng" → "https://verityhomes.ng/"; null if it isn't a website. */
export function normalizeWebsiteUrl(raw: string): string | null {
  const trimmed = raw.trim();
  const withScheme = /^[a-z][a-z\d+.-]*:/i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  if (!URL.canParse(withScheme)) return null;
  const url = new URL(withScheme);
  if (!/^https?:$/.test(url.protocol) || url.username || url.password) {
    return null;
  }
  // A real domain: browsers send leads from it, so it has to be public.
  if (!/^([a-z\d-]+\.)+[a-z][a-z\d-]+$/.test(url.hostname)) return null;
  url.protocol = "https:";
  url.port = "";
  url.hash = "";
  return url.href;
}

/** "https://www.verityhomes.ng/" → "verityhomes.ng" */
export function websiteDomain(url: string) {
  return new URL(url).hostname.replace(/^www\./, "");
}

/**
 * The CORS allowlist: the client's own domain over https, with and without
 * www. "null" (sandboxed pages, local files) and subdomains don't match.
 */
export function isAllowedLeadOrigin(websiteUrl: string | null, origin: string) {
  if (!websiteUrl) return false;
  const domain = websiteDomain(websiteUrl);
  return origin === `https://${domain}` || origin === `https://www.${domain}`;
}
