import { IntegrationError } from "@/server/errors";

import { accessToken, clearTokenCache } from "./auth";
import type { GoogleConfig } from "./config";

const TIMEOUT_MS = 20_000;
const MAX_ATTEMPTS = 3;
const RETRY_DELAY_MS = 1_000;

/**
 * Google answered that our service account can't read this property (403),
 * or that it doesn't exist (404). The team fixes it by adding the account as
 * a Viewer or correcting the ID, so it's shown to them, not retried.
 */
export class GoogleAccessError extends IntegrationError {
  constructor(
    readonly api: "ga4" | "search-console",
    status: number,
  ) {
    super("google", `${api} responded ${status}`, status);
    this.name = "GoogleAccessError";
  }
}

function isRetryable(status: number) {
  return status === 429 || status >= 500;
}

export type GoogleRequestOptions = {
  fetchImpl?: typeof fetch;
  /** Tests pass 0. */
  retryDelayMs?: number;
};

/** POSTs JSON to a Google API with the service account's token. */
export async function googlePost(
  config: GoogleConfig,
  api: "ga4" | "search-console",
  url: string,
  body: unknown,
  {
    fetchImpl = fetch,
    retryDelayMs = RETRY_DELAY_MS,
  }: GoogleRequestOptions = {},
): Promise<unknown> {
  let lastError: IntegrationError | undefined;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    if (attempt > 1 && retryDelayMs > 0) {
      await new Promise((resolve) =>
        setTimeout(resolve, retryDelayMs * attempt),
      );
    }
    const token = await accessToken(config, fetchImpl);
    let response: Response;
    try {
      response = await fetchImpl(url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
        cache: "no-store",
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch (error) {
      lastError = new IntegrationError(
        "google",
        `${api} request failed: ${error instanceof Error ? error.name : "unknown"}`,
      );
      continue;
    }
    if (response.ok) return response.json();
    await response.body?.cancel();
    if (response.status === 403 || response.status === 404) {
      throw new GoogleAccessError(api, response.status);
    }
    // A token Google stopped accepting: get a new one on the next try.
    if (response.status === 401) clearTokenCache();
    lastError = new IntegrationError(
      "google",
      `${api} responded ${response.status}`,
      response.status,
    );
    if (response.status !== 401 && !isRetryable(response.status)) break;
  }
  throw lastError ?? new IntegrationError("google", `${api}: unknown error`);
}
