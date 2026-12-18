import { createSign } from "node:crypto";

import { IntegrationError } from "@/server/errors";

import type { GoogleConfig } from "./config";

const TOKEN_URL = "https://oauth2.googleapis.com/token";
const SCOPES = [
  "https://www.googleapis.com/auth/analytics.readonly",
  "https://www.googleapis.com/auth/webmasters.readonly",
].join(" ");
const TIMEOUT_MS = 10_000;
const LIFETIME_S = 3600;

function base64url(value: string | Buffer) {
  return Buffer.from(value).toString("base64url");
}

/** A service-account JWT (RS256), traded for an access token. */
export function signAssertion(config: GoogleConfig, now: Date) {
  const iat = Math.floor(now.getTime() / 1000);
  const header = base64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = base64url(
    JSON.stringify({
      iss: config.email,
      scope: SCOPES,
      aud: TOKEN_URL,
      iat,
      exp: iat + LIFETIME_S,
    }),
  );
  const signer = createSign("RSA-SHA256");
  signer.update(`${header}.${claims}`);
  return `${header}.${claims}.${base64url(signer.sign(config.privateKey))}`;
}

type CachedToken = { email: string; token: string; expiresAt: number };
let cached: CachedToken | null = null;

/** Forget the cached token (tests, or after Google rejects it). */
export function clearTokenCache() {
  cached = null;
}

/**
 * A read-only access token, reused until a minute before it expires. Google
 * answers 400/401 for a bad or revoked key: that's an IntegrationError with
 * the status, never the key or Google's body.
 */
export async function accessToken(
  config: GoogleConfig,
  fetchImpl: typeof fetch = fetch,
  now = new Date(),
): Promise<string> {
  if (
    cached?.email === config.email &&
    cached.expiresAt - 60_000 > now.getTime()
  ) {
    return cached.token;
  }
  let response: Response;
  try {
    response = await fetchImpl(TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
        assertion: signAssertion(config, now),
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    throw new IntegrationError(
      "google",
      `Token request failed: ${error instanceof Error ? error.name : "unknown"}`,
    );
  }
  if (!response.ok) {
    await response.body?.cancel();
    throw new IntegrationError(
      "google",
      `Token request responded ${response.status}`,
      response.status,
    );
  }
  const body = (await response.json()) as {
    access_token?: unknown;
    expires_in?: unknown;
  };
  if (typeof body.access_token !== "string") {
    throw new IntegrationError("google", "Token response had no token");
  }
  const seconds = typeof body.expires_in === "number" ? body.expires_in : 3600;
  cached = {
    email: config.email,
    token: body.access_token,
    expiresAt: now.getTime() + seconds * 1000,
  };
  return body.access_token;
}
