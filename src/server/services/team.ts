import "server-only";

import type { AgencyRole, Prisma } from "@/generated/prisma/client";
import { db } from "@/server/db";
import { NotFoundError, ValidationError } from "@/server/errors";
import { teamChangeProblem } from "@/server/services/team-rules";
import { parseOwnerEmails } from "@/server/services/user-sync";

/** Still the lawyer's to finish. */
const OPEN_ORDER: Prisma.OrderWhereInput = {
  status: { notIn: ["COMPLETED", "REFUNDED", "CANCELLED"] },
};

const ownerEmails = () => parseOwnerEmails(process.env.OWNER_EMAILS);

/** Everyone on the team, deactivated people last, and open invites. */
export async function getTeamPage(viewerId: string) {
  const owners = ownerEmails();
  const [people, invites, clientCount] = await Promise.all([
    db.user.findMany({
      where: {
        OR: [{ agencyRole: { not: null } }, { deactivatedRole: { not: null } }],
      },
      select: {
        id: true,
        name: true,
        email: true,
        agencyRole: true,
        deactivatedRole: true,
        deactivatedAt: true,
        lastSignInAt: true,
        assignments: {
          select: { client: { select: { name: true } } },
          orderBy: { client: { name: "asc" } },
        },
        _count: { select: { assignedOrders: { where: OPEN_ORDER } } },
      },
      orderBy: [
        { deactivatedAt: { sort: "asc", nulls: "first" } },
        { name: "asc" },
      ],
    }),
    db.teamInvite.findMany({
      where: { acceptedAt: null },
      select: {
        id: true,
        email: true,
        role: true,
        clerkInvitationId: true,
        updatedAt: true,
      },
      orderBy: { updatedAt: "desc" },
    }),
    db.client.count(),
  ]);
  return {
    clientCount,
    invites,
    people: people.map(({ assignments, _count, ...person }) => ({
      ...person,
      clients: assignments.map(({ client }) => client.name),
      openOrders: _count.assignedOrders,
      isYou: person.id === viewerId,
      // Their role comes back from OWNER_EMAILS on every sign-in.
      fromEnv: owners.has(person.email),
    })),
  };
}
export type TeamPage = Awaited<ReturnType<typeof getTeamPage>>;
export type TeamPerson = TeamPage["people"][number];

/**
 * Changes one person's place on the team: a new role, or null to deactivate.
 * Serializable, so two owners can't each remove the other at the same time.
 */
async function changeMember(
  actorUserId: string,
  userId: string,
  role: AgencyRole | null,
  now: Date,
) {
  await db.$transaction(
    async (tx) => {
      const target = await tx.user.findUnique({
        where: { id: userId },
        select: { id: true, email: true, agencyRole: true },
      });
      if (!target?.agencyRole) throw new NotFoundError();
      if (target.agencyRole === role) return;
      const otherOwners = await tx.user.count({
        where: { agencyRole: "OWNER", id: { not: userId } },
      });
      const problem = teamChangeProblem({
        actorId: actorUserId,
        target,
        role,
        ownerEmails: ownerEmails(),
        otherOwners,
      });
      if (problem) throw new ValidationError(problem);
      await tx.user.update({
        where: { id: userId },
        data:
          role === null
            ? {
                agencyRole: null,
                deactivatedRole: target.agencyRole,
                deactivatedAt: now,
              }
            : { agencyRole: role },
      });
      await tx.auditLog.create({
        data: {
          actorUserId,
          action: role === null ? "team.deactivated" : "team.role-changed",
          detail: { userId, before: target.agencyRole, after: role },
        },
      });
    },
    { isolationLevel: "Serializable" },
  );
}

/** The caller checks the actor is OWNER. */
export function changeTeamRole(
  actorUserId: string,
  input: { userId: string; role: AgencyRole },
) {
  return changeMember(actorUserId, input.userId, input.role, new Date());
}

/**
 * Takes their role away; every role check then leaves them out. They keep
 * their sign-in and see the portal like anyone else.
 */
export function deactivateMember(
  actorUserId: string,
  input: { userId: string },
  now = new Date(),
) {
  return changeMember(actorUserId, input.userId, null, now);
}

export async function reactivateMember(
  actorUserId: string,
  input: { userId: string },
) {
  const target = await db.user.findUnique({
    where: { id: input.userId },
    select: { deactivatedRole: true },
  });
  const role = target?.deactivatedRole;
  if (!role) throw new NotFoundError();
  await db.$transaction([
    db.user.updateMany({
      where: { id: input.userId, deactivatedRole: role },
      data: { agencyRole: role, deactivatedRole: null, deactivatedAt: null },
    }),
    db.auditLog.create({
      data: {
        actorUserId,
        action: "team.reactivated",
        detail: { userId: input.userId, role },
      },
    }),
  ]);
}
