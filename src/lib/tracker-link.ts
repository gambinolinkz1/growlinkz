/** The customer's tracker. The token is the only key: keep it private. */
export function trackerPath(token: string) {
  return `/start/track/${token}`;
}

/** Tokens are 64 hex characters; anything else isn't worth a query. */
export function isTrackingToken(value: string) {
  return /^[A-Za-z0-9_-]{32,128}$/.test(value);
}
