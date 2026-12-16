import "server-only";

import * as Sentry from "@sentry/nextjs";

import type { ClientRole } from "@/generated/prisma/client";
import { absoluteUrl } from "@/lib/site-url";
import { db } from "@/server/db";
import { NotFoundError, ValidationError } from "@/server/errors";
import {
  revokeInvitation,
  sendInvitation,
} from "@/server/integrations/clerk/invitations";

/** Old links must not keep working, but a failure here isn't the team's. */
async function revokeQuietly(invitationId: string | null) {
  if (!invitationId) return;
  try {
    await revokeInvitation(invitationId);
  } catch (error) {
    Sentry.captureException(error, {
      tags: { action: "client-invite.revoke" },
    });
  }
}

/**
 * Saves the invite, then has Clerk email it. Access comes from our row and a
 * verified email (claimInvites), never from the link. Inviting the same
 * address again sends a new email. The caller has checked the client.
 */
export async function inviteToClient(
  actorUserId: string,
  input: { clientId: string; email: string; role: ClientRole },
) {
  const { clientId, email, role } = input;
  const existing = await db.user.findUnique({
    where: { email },
    select: { agencyRole: true, memberships: { where: { clientId } } },
  });
  if (existing?.agencyRole) {
    throw new ValidationError("That person is on the Growlinkz team already.");
  }
  if (existing?.memberships.length) {
    throw new ValidationError("That person already has access.");
  }

  const previous = await db.clientInvite.findUnique({
    where: { clientId_email: { clientId, email } },
    select: { clerkInvitationId: true },
  });
  const invite = await db.clientInvite.upsert({
    where: { clientId_email: { clientId, email } },
    create: { clientId, email, role, invitedByUserId: actorUserId },
    update: {
      role,
      invitedByUserId: actorUserId,
      acceptedAt: null,
      clerkInvitationId: null,
    },
  });
  await db.auditLog.create({
    data: {
      actorUserId,
      clientId,
      action: "client-invite.sent",
      detail: { inviteId: invite.id, role },
    },
  });
  await revokeQuietly(previous?.clerkInvitationId ?? null);

  let clerkInvitationId: string;
  try {
    clerkInvitationId = await sendInvitation(email, absoluteUrl("/invite"));
  } catch (error) {
    Sentry.captureException(error, { tags: { action: "client-invite.send" } });
    throw new ValidationError(
      "Saved, but the email didn’t go out. Invite them again, or ask them to sign up with this address.",
    );
  }
  // updateMany: the invite may have been withdrawn while Clerk was working.
  await db.clientInvite.updateMany({
    where: { id: invite.id },
    data: { clerkInvitationId },
  });
}

export async function withdrawInvite(
  actorUserId: string,
  input: { clientId: string; inviteId: string },
) {
  const invite = await db.clientInvite.findFirst({
    where: { id: input.inviteId, clientId: input.clientId, acceptedAt: null },
    select: { id: true, clerkInvitationId: true },
  });
  if (!invite) throw new NotFoundError();
  await db.$transaction([
    db.clientInvite.deleteMany({
      where: { id: invite.id, clientId: input.clientId },
    }),
    db.auditLog.create({
      data: {
        actorUserId,
        clientId: input.clientId,
        action: "client-invite.withdrawn",
        detail: { inviteId: invite.id },
      },
    }),
  ]);
  await revokeQuietly(invite.clerkInvitationId);
}

export async function removeMember(
  actorUserId: string,
  input: { clientId: string; membershipId: string },
) {
  const { count } = await db.clientMembership.deleteMany({
    where: { id: input.membershipId, clientId: input.clientId },
  });
  if (count === 0) throw new NotFoundError();
  await db.auditLog.create({
    data: {
      actorUserId,
      clientId: input.clientId,
      action: "client-member.removed",
      detail: { membershipId: input.membershipId },
    },
  });
}
