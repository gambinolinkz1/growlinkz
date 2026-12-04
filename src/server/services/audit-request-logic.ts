import { createHmac } from "node:crypto";

import type { AuditRequest, PrismaClient } from "@/generated/prisma/client";
import type { AuditRequestInput } from "@/lib/validation/audit-request";
import { RateLimitedError } from "@/server/errors";

export const RATE_LIMIT = { max: 3, windowMs: 60 * 60 * 1000 };
export const DUPLICATE_WINDOW_MS = 24 * 60 * 60 * 1000;

export type AuditRequestDb = {
  auditRequest: Pick<
    PrismaClient["auditRequest"],
    "count" | "findFirst" | "findUnique" | "create" | "update"
  >;
};

export function hashIp(ip: string, secret: string) {
  return createHmac("sha256", secret).update(ip).digest("hex");
}

/**
 * Saves an audit request unless the sender is over the rate limit. A repeat
 * of the same WhatsApp number within 24h is accepted without a new row or
 * email, so double-submits don't spam the team.
 */
export async function createAuditRequest(
  deps: {
    db: AuditRequestDb;
    now: Date;
    enqueueEmail: (auditRequestId: string) => Promise<void>;
  },
  input: AuditRequestInput,
  ipHash: string,
): Promise<{ status: "created" | "duplicate"; id: string }> {
  const { db, now } = deps;

  const recentFromIp = await db.auditRequest.count({
    where: {
      ipHash,
      createdAt: { gte: new Date(now.getTime() - RATE_LIMIT.windowMs) },
    },
  });
  if (recentFromIp >= RATE_LIMIT.max) {
    throw new RateLimitedError();
  }

  const duplicate = await db.auditRequest.findFirst({
    where: {
      whatsapp: input.whatsapp,
      createdAt: { gte: new Date(now.getTime() - DUPLICATE_WINDOW_MS) },
    },
    select: { id: true },
  });
  if (duplicate) {
    return { status: "duplicate", id: duplicate.id };
  }

  const created = await db.auditRequest.create({
    data: { business: input.business, whatsapp: input.whatsapp, ipHash },
    select: { id: true },
  });
  await deps.enqueueEmail(created.id);
  return { status: "created", id: created.id };
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

const lagosTime = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Africa/Lagos",
  weekday: "short",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

export function buildAuditRequestEmail(
  request: Pick<AuditRequest, "id" | "business" | "whatsapp" | "createdAt">,
) {
  const when = `${lagosTime.format(request.createdAt)} (Lagos)`;
  const waLink = `https://wa.me/${request.whatsapp.replace(/^\+/, "")}`;
  const subject = `New audit request: ${request.business}`;
  const text = [
    "A new free growth audit was requested on the landing page.",
    "",
    `Business / handle: ${request.business}`,
    `WhatsApp: ${request.whatsapp} (${waLink})`,
    `Received: ${when}`,
    "",
    "Reply within 48 hours with the mock-up and 90-day plan.",
  ].join("\n");
  const html = `<p>A new free growth audit was requested on the landing page.</p>
<table cellpadding="4">
<tr><td><strong>Business / handle</strong></td><td>${escapeHtml(request.business)}</td></tr>
<tr><td><strong>WhatsApp</strong></td><td><a href="${waLink}">${escapeHtml(request.whatsapp)}</a></td></tr>
<tr><td><strong>Received</strong></td><td>${escapeHtml(when)}</td></tr>
</table>
<p>Reply within 48 hours with the mock-up and 90-day plan.</p>`;

  return { subject, text, html };
}

/** Sends the team email once; a retry after success is a no-op. */
export async function sendAuditRequestEmail(
  deps: {
    db: AuditRequestDb;
    now: () => Date;
    from: string;
    to: string[];
    send: (email: {
      from: string;
      to: string[];
      subject: string;
      text: string;
      html: string;
      idempotencyKey: string;
    }) => Promise<unknown>;
  },
  auditRequestId: string,
): Promise<"sent" | "already-sent" | "missing"> {
  const request = await deps.db.auditRequest.findUnique({
    where: { id: auditRequestId },
  });
  if (!request) return "missing";
  if (request.emailedAt) return "already-sent";

  await deps.send({
    from: deps.from,
    to: deps.to,
    ...buildAuditRequestEmail(request),
    idempotencyKey: `audit-request/${request.id}`,
  });
  await deps.db.auditRequest.update({
    where: { id: request.id },
    data: { emailedAt: deps.now() },
  });
  return "sent";
}
