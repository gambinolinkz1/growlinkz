import { CONTACT_EMAIL } from "@/config/site";
import { IntegrationError } from "@/server/errors";

const RESEND_URL = "https://api.resend.com/emails";
const TIMEOUT_MS = 10_000;
const MAX_ATTEMPTS = 2;

export type Email = {
  from: string;
  to: string[];
  subject: string;
  text: string;
  html: string;
  /** Defaults to CONTACT_EMAIL, so replies reach a person. */
  replyTo?: string;
  /** Resend drops repeats with the same key for 24h, so retries are safe. */
  idempotencyKey: string;
};

function isRetryable(status: number) {
  return status === 429 || status >= 500;
}

export async function sendEmail(
  email: Email,
  apiKey = process.env.RESEND_API_KEY,
  fetchImpl: typeof fetch = fetch,
): Promise<{ id: string }> {
  if (!apiKey) {
    throw new IntegrationError("resend", "RESEND_API_KEY is not set");
  }

  let lastError: IntegrationError | undefined;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    let response: Response;
    try {
      response = await fetchImpl(RESEND_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "Idempotency-Key": email.idempotencyKey,
        },
        body: JSON.stringify({
          from: email.from,
          to: email.to,
          subject: email.subject,
          text: email.text,
          html: email.html,
          reply_to: email.replyTo ?? CONTACT_EMAIL,
        }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch (error) {
      lastError = new IntegrationError(
        "resend",
        `Request failed: ${error instanceof Error ? error.name : "unknown"}`,
      );
      continue;
    }

    if (response.ok) {
      const body = (await response.json()) as { id?: unknown };
      return { id: typeof body.id === "string" ? body.id : "" };
    }

    lastError = new IntegrationError(
      "resend",
      `Resend responded ${response.status}`,
      response.status,
    );
    if (!isRetryable(response.status)) break;
  }

  throw lastError ?? new IntegrationError("resend", "Unknown error");
}
