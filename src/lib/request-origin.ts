/**
 * The address the visitor is using, e.g. a preview's. Uses the forwarded host
 * because the Codespaces proxy rewrites Origin to localhost.
 */
export function requestOrigin(headerList: Headers): string | null {
  const first = (name: string) => headerList.get(name)?.split(",")[0]?.trim();
  const host = first("x-forwarded-host") || first("host");
  const url = `${first("x-forwarded-proto") || "https"}://${host}`;
  return host && URL.canParse(url) ? new URL(url).origin : null;
}
