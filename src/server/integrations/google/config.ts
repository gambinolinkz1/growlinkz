import { z } from "zod";

export type GoogleConfig = {
  /** Shown to the team: they add it as a Viewer in GA4 and Search Console. */
  email: string;
  privateKey: string;
};

type GoogleEnv = Record<string, string | undefined>;

const keySchema = z.object({
  client_email: z.string().email(),
  private_key: z.string().includes("PRIVATE KEY"),
});

/** The service account's email alone, for the setup steps in admin. */
export function serviceAccountEmail(env: GoogleEnv = process.env) {
  return env.GOOGLE_SA_EMAIL?.trim() || null;
}

/**
 * The service account from GOOGLE_SA_EMAIL and GOOGLE_SA_KEY (the JSON key
 * file, base64). Null when either is missing or the key can't be read; the
 * error never includes the key.
 */
export function googleConfig(
  env: GoogleEnv = process.env,
): GoogleConfig | null {
  const email = serviceAccountEmail(env);
  const encoded = env.GOOGLE_SA_KEY?.trim();
  if (!email || !encoded) return null;
  try {
    const json: unknown = JSON.parse(
      Buffer.from(encoded, "base64").toString("utf8"),
    );
    const key = keySchema.safeParse(json);
    return key.success ? { email, privateKey: key.data.private_key } : null;
  } catch {
    return null;
  }
}
