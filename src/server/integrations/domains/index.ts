/** "unknown" = the registry didn't give a usable answer in time. */
export type DomainStatus = "registered" | "unregistered" | "unknown";

export type DomainLookup = (domain: string) => Promise<DomainStatus>;

const TIMEOUT_MS = 5_000;

// Registry RDAP servers from https://data.iana.org/rdap/dns.json. Free, no key.
const RDAP_SERVERS: Record<string, string> = {
  com: "https://rdap.verisign.com/com/v1/",
  ng: "https://rdap.nic.net.ng/",
};

/**
 * Asks the registry whether a domain is registered. Never throws: a timeout,
 * error page or odd answer is "unknown", so an outage can't look like a free
 * domain. No retry, because the visitor is waiting.
 */
export async function lookupDomain(
  domain: string,
  fetchImpl: typeof fetch = fetch,
  timeoutMs = TIMEOUT_MS,
): Promise<DomainStatus> {
  const server = RDAP_SERVERS[domain.split(".").at(-1) ?? ""];
  if (!server) return "unknown";
  try {
    const response = await fetchImpl(
      `${server}domain/${encodeURIComponent(domain)}`,
      {
        headers: { Accept: "application/rdap+json" },
        signal: AbortSignal.timeout(timeoutMs),
        cache: "no-store",
      },
    );
    // A proxy's own 404 page is HTML; only an RDAP 404 means "no such domain".
    const isRdap = response.headers.get("content-type")?.includes("json");
    await response.body?.cancel();
    if (!isRdap) return "unknown";
    if (response.status === 200) return "registered";
    return response.status === 404 ? "unregistered" : "unknown";
  } catch {
    return "unknown";
  }
}
