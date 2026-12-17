import "server-only";

import * as Sentry from "@sentry/nextjs";

import type { AgencyRole } from "@/generated/prisma/client";
import { absoluteUrl } from "@/lib/site-url";
import { db } from "@/server/db";
import { NotFoundError, ValidationError } from "@/server/errors";
import {
  revokeInvitation,
  sendInvitation,
} from "@/server/integrations/clerk/invitations";
import { parseOwnerEmails } from "@/server/services/user-sync";

/** Old links must not keep working, but a failure here isn't the OWNER's. */
async function revokeQuietly(invitationId: string | null) {
  if (!invitationId) return;
  try {
    await revokeInvitation(invitationId);
  } catch (error) {
    Sentry.captureException(error, { tags: { action: "team-invite.revoke" } });
  }
}

/** Why this email can't be invited, or null. */
async function inviteProblem(email: string) {
  if (parseOwnerEmails(process.env.OWNER_EMAILS).has(email)) {
    return "That person is an owner already (OWNER_EMAILS).";
  }
  const existing = await db.user.findUnique({
    where: { email },
    select: { agencyRole: true, deactivatedRole: true },
  });
  if (existing?.agencyRole) {
    return "That person is on the team already. Change their role in the list instead.";
  }
  if (existing?.deactivatedRole) {
    return "That person was deactivated. Reactivate them in the list instead.";
  }
  return null;
}

/**
 * Saves the invite, then has Clerk email it. The role comes from our row and
 * a verified email (claimTeamInvite), never from the link. Inviting the same
 * address again replaces the old invite and link. The caller checks OWNER.
 */
export async function inviteToTeam(
  actorUserId: string,
  input: { email: string; role: AgencyRole },
  action = "team-invite.sent",
) {
  const { email, role } = input;
  const problem = await inviteProblem(email);
  if (problem) throw new ValidationError(problem);

  const previous = await db.teamInvite.findUnique({
    where: { email },
    select: { clerkInvitationId: true },
  });
  const invite = await db.teamInvite.upsert({
    where: { email },
    create: { email, role, invitedByUserId: actorUserId },
    update: {
      role,
      invitedByUserId: actorUserId,
      acceptedAt: null,
      clerkInvitationId: null,
    },
  });
  await db.auditLog.create({
    data: { actorUserId, action, detail: { inviteId: invite.id, role } },
  });
  await revokeQuietly(previous?.clerkInvitationId ?? null);

  let clerkInvitationId: string;
  try {
    clerkInvitationId = await sendInvitation(email, absoluteUrl("/invite"));
  } catch (error) {
    Sentry.captureException(error, { tags: { action: "team-invite.send" } });
    throw new ValidationError(
      "Saved, but the email didn’t go out. Press Resend, or ask them to sign up with this address.",
    );
  }
  // updateMany: the invite may have been revoked while Clerk was working.
  await db.teamInvite.updateMany({
    where: { id: invite.id, acceptedAt: null },
    data: { clerkInvitationId },
  });
}

async function openInvite(inviteId: string) {
  const invite = await db.teamInvite.findFirst({
    where: { id: inviteId, acceptedAt: null },
    select: { id: true, email: true, role: true, clerkInvitationId: true },
  });
  if (!invite) throw new NotFoundError();
  return invite;
}

/** A new email and link; the old link stops working. */
export async function resendTeamInvite(
  actorUserId: string,
  input: { inviteId: string },
) {
  const invite = await openInvite(input.inviteId);
  await inviteToTeam(actorUserId, invite, "team-invite.resent");
  return invite.email;
}

export async function revokeTeamInvite(
  actorUserId: string,
  input: { inviteId: string },
) {
  const invite = await openInvite(input.inviteId);
  await db.$transaction([
    db.teamInvite.deleteMany({ where: { id: invite.id, acceptedAt: null } }),
    db.auditLog.create({
      data: {
        actorUserId,
        action: "team-invite.revoked",
        detail: { inviteId: invite.id, role: invite.role },
      },
    }),
  ]);
  await revokeQuietly(invite.clerkInvitationId);
  return invite.email;
}
