import "server-only";

import { hashIp } from "@/server/services/audit-request-logic";

function ipHashSecret() {
  const secret = process.env.IP_HASH_SECRET;
  if (secret) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error("IP_HASH_SECRET is not set");
  }
  return "growlinkz-dev-only";
}

/** HMAC of the visitor's IP for rate limiting. The raw IP is never stored. */
export function hashClientIp(ip: string) {
  return hashIp(ip, ipHashSecret());
}
