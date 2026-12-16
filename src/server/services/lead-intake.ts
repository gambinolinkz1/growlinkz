import "server-only";

import * as Sentry from "@sentry/nextjs";

import { Prisma } from "@/generated/prisma/client";
import { inngest } from "@/inngest/client";
import { leadChannel } from "@/lib/leads";
import {
  HONEYPOT_FIELD,
  leadSchema,
  type LeadInput,
} from "@/lib/validation/lead";
import { isAllowedLeadOrigin } from "@/lib/website-url";
import { db } from "@/server/db";
import { RateLimitedError } from "@/server/errors";
import { hashClientIp } from "@/server/services/ip-hash";
import { findClientByLeadKey } from "@/server/services/lead-key";
import { consumeRateLimit } from "@/server/services/rate-limit-logic";

export const LEAD_CREATED_EVENT = "lead/created";
const MAX_BODY_CHARS = 20_000;

type Reply = { status: number; body: { ok: boolean; message?: string } };

const refuse = (status: number, message: string): Reply => ({
  status,
  body: { ok: false, message },
});

/**
 * Whose key it is, and whether this page may use it. Browsers always send
 * Origin on a POST; a client's own server sends none, and the key is enough.
 */
export async function checkLeadSender(key: string, origin: string | null) {
  const client = await findClientByLeadKey(key);
  if (!client) return { ok: false as const, ...refuse(404, "Unknown key.") };
  if (origin !== null && !isAllowedLeadOrigin(client.websiteUrl, origin)) {
    return {
      ok: false as const,
      ...refuse(403, "This website isn’t allowed to use this key."),
    };
  }
  return { ok: true as const, clientId: client.id };
}

/** JSON or an ordinary form post → plain fields, or null. */
async function readFields(request: Request) {
  const type = request.headers.get("content-type") ?? "";
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY_CHARS) {
    return null;
  }
  try {
    if (type.startsWith("multipart/form-data")) {
      return Object.fromEntries(await request.formData());
    }
    const text = await request.text();
    if (text.length > MAX_BODY_CHARS) return null;
    if (type.startsWith("application/x-www-form-urlencoded")) {
      return Object.fromEntries(new URLSearchParams(text));
    }
    const body: unknown = JSON.parse(text);
    return body !== null && typeof body === "object"
      ? (body as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

/** Only the path: query strings can hold ad click ids and personal data. */
function pagePath(page: string | undefined) {
  if (!page || !URL.canParse(page, "https://site.invalid")) return null;
  return new URL(page, "https://site.invalid").pathname;
}

async function saveLead(clientId: string, input: LeadInput) {
  const { id, page, utm_source, utm_medium, utm_campaign, ...details } = input;
  const landingPage = pagePath(page);
  const hasUtm = utm_source || utm_medium || utm_campaign;
  try {
    return await db.lead.create({
      data: {
        clientId,
        ...details,
        channel: leadChannel(utm_source),
        sourceLabel: utm_campaign ?? landingPage,
        landingPage,
        ...(hasUtm && { utm: { utm_source, utm_medium, utm_campaign } }),
        externalRef: id,
      },
      select: { id: true },
    });
  } catch (error) {
    const sentBefore =
      id !== undefined &&
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002";
    if (sentBefore) return null;
    throw error;
  }
}

/** One enquiry for a client whose key and origin are already checked. */
export async function receiveLead(
  clientId: string,
  request: Request,
  ip: string,
  now = new Date(),
): Promise<Reply> {
  try {
    const visitor = hashClientIp(`${clientId}:${ip}`);
    await consumeRateLimit(db, "leads.visitor", visitor, now);
    await consumeRateLimit(db, "leads.client", `client:${clientId}`, now);
  } catch (error) {
    if (error instanceof RateLimitedError) {
      return refuse(429, "Too many enquiries. Please try again later.");
    }
    throw error;
  }

  const fields = await readFields(request);
  if (!fields) return refuse(400, "Send the form as JSON or form fields.");
  // Bots get the same answer as people, so they learn nothing.
  if (fields[HONEYPOT_FIELD]) return { status: 201, body: { ok: true } };
  const parsed = leadSchema.safeParse(fields);
  if (!parsed.success) return refuse(400, parsed.error.issues[0].message);

  const lead = await saveLead(clientId, parsed.data);
  if (!lead) return { status: 200, body: { ok: true } };
  try {
    await inngest.send({
      id: `lead-created-${lead.id}`,
      name: LEAD_CREATED_EVENT,
      data: { leadId: lead.id },
    });
  } catch (error) {
    // The lead is safe in the portal; only its email is lost.
    Sentry.captureException(error, {
      tags: { action: "lead.enqueue" },
      extra: { leadId: lead.id, clientId },
    });
  }
  return { status: 201, body: { ok: true } };
}
