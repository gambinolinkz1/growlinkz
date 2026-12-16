import "server-only";

import type { LeadEmails } from "@/generated/prisma/client";
import { lagosDayRange } from "@/lib/lagos-time";
import { absoluteUrl } from "@/lib/site-url";
import { db } from "@/server/db";
import { sendEmail } from "@/server/integrations/resend/send-email";
import {
  buildLeadDigest,
  buildLeadEmail,
} from "@/server/services/lead-email-logic";

const from = () =>
  process.env.AUDIT_FROM_EMAIL || "Growlinkz <onboarding@resend.dev>";
const leadsUrl = () => absoluteUrl("/portal/leads");

const member = {
  id: true,
  leadEmails: true,
  clientId: true,
  user: { select: { email: true } },
  client: { select: { name: true } },
} as const;

/** Ids only: Inngest stores what a step returns, so no names or emails. */
export async function leadEmailMembers(leadId: string) {
  const lead = await db.lead.findUnique({
    where: { id: leadId },
    select: { clientId: true },
  });
  if (!lead) return [];
  const members = await db.clientMembership.findMany({
    where: { clientId: lead.clientId, leadEmails: "EACH" },
    select: { id: true },
  });
  return members.map(({ id }) => id);
}

/** The member, if they are still there and still want these emails. */
async function findMember(membershipId: string, wants: LeadEmails) {
  const found = await db.clientMembership.findUnique({
    where: { id: membershipId },
    select: member,
  });
  return found?.leadEmails === wants ? found : null;
}

export async function deliverLeadEmail(leadId: string, membershipId: string) {
  const to = await findMember(membershipId, "EACH");
  if (!to) return "skipped";
  // Scoped by the member's client: never another client's lead.
  const lead = await db.lead.findFirst({
    where: { id: leadId, clientId: to.clientId },
  });
  if (!lead) return "skipped";
  await sendEmail({
    from: from(),
    to: [to.user.email],
    ...buildLeadEmail(to.client.name, lead, leadsUrl()),
    idempotencyKey: `lead/${leadId}/${membershipId}`,
  });
  return "sent";
}

export async function leadDigestMembers() {
  const members = await db.clientMembership.findMany({
    where: { leadEmails: "DAILY" },
    select: { id: true },
  });
  return members.map(({ id }) => id);
}

/** One day's leads (Lagos, "2026-12-15") to one member; nothing on quiet days. */
export async function deliverLeadDigest(membershipId: string, day: string) {
  const to = await findMember(membershipId, "DAILY");
  if (!to) return "skipped";
  const { start, end } = lagosDayRange(day);
  const leads = await db.lead.findMany({
    where: { clientId: to.clientId, createdAt: { gte: start, lt: end } },
    orderBy: { createdAt: "asc" },
  });
  if (leads.length === 0) return "no-leads";
  await sendEmail({
    from: from(),
    to: [to.user.email],
    ...buildLeadDigest(to.client.name, leads, leadsUrl()),
    idempotencyKey: `lead-digest/${day}/${membershipId}`,
  });
  return "sent";
}

export async function setLeadEmails(
  userId: string,
  clientId: string,
  leadEmails: LeadEmails,
) {
  await db.clientMembership.updateMany({
    where: { userId, clientId },
    data: { leadEmails },
  });
}

/** null for team members previewing the portal: they get no lead emails. */
export async function getLeadEmails(userId: string, clientId: string) {
  const membership = await db.clientMembership.findUnique({
    where: { userId_clientId: { userId, clientId } },
    select: { leadEmails: true },
  });
  return membership?.leadEmails ?? null;
}
