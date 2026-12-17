import type { PrismaClient, User } from "@/generated/prisma/client";

/**
 * Gives someone the role of an open team invite for one of their VERIFIED
 * emails, once. Google sign-ups count: Clerk marks those emails verified.
 * Returns the user as it now is. The caller must never pass an unverified
 * address.
 */
export async function claimTeamInvite<
  U extends Pick<User, "id" | "agencyRole" | "deactivatedRole">,
>(
  db: Pick<PrismaClient, "teamInvite" | "$transaction">,
  user: U,
  verifiedEmails: string[],
  now: Date,
): Promise<U> {
  // On the team already, or deactivated: only the OWNER changes that.
  if (
    user.agencyRole !== null ||
    user.deactivatedRole !== null ||
    verifiedEmails.length === 0
  ) {
    return user;
  }
  const invite = await db.teamInvite.findFirst({
    where: { email: { in: verifiedEmails }, acceptedAt: null },
    select: { id: true, role: true },
    orderBy: { updatedAt: "desc" },
  });
  if (!invite) return user;
  return db.$transaction(async (tx) => {
    // Still open? It may have been revoked or used a moment ago.
    const { count } = await tx.teamInvite.updateMany({
      where: { id: invite.id, acceptedAt: null },
      data: { acceptedAt: now },
    });
    if (count === 0) return user;
    await tx.user.update({
      where: { id: user.id },
      data: { agencyRole: invite.role },
    });
    await tx.auditLog.create({
      data: {
        actorUserId: user.id,
        action: "team-invite.accepted",
        detail: { inviteId: invite.id, role: invite.role },
      },
    });
    return { ...user, agencyRole: invite.role };
  });
}
