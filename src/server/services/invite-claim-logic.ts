import type { PrismaClient, User } from "@/generated/prisma/client";

/**
 * Turns open invites for someone's VERIFIED emails into memberships. Each
 * invite works once. The caller must never pass an unverified address.
 */
export async function claimInvites(
  db: Pick<PrismaClient, "clientInvite" | "$transaction">,
  user: Pick<User, "id" | "agencyRole">,
  verifiedEmails: string[],
  now: Date,
) {
  // The team reaches clients by role and assignment, not membership.
  if (user.agencyRole !== null || verifiedEmails.length === 0) return 0;
  const invites = await db.clientInvite.findMany({
    where: { email: { in: verifiedEmails }, acceptedAt: null },
    select: { id: true, clientId: true, role: true },
  });
  let claimed = 0;
  for (const invite of invites) {
    claimed += await db.$transaction(async (tx) => {
      // Still open? It may have been withdrawn or used a moment ago.
      const { count } = await tx.clientInvite.updateMany({
        where: { id: invite.id, acceptedAt: null },
        data: { acceptedAt: now },
      });
      if (count === 0) return 0;
      const ids = { userId: user.id, clientId: invite.clientId };
      await tx.clientMembership.upsert({
        where: { userId_clientId: ids },
        create: { ...ids, role: invite.role },
        update: { role: invite.role },
      });
      return 1;
    });
  }
  return claimed;
}
