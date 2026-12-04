import "server-only";

import { db } from "@/server/db";
import { ForbiddenError } from "@/server/errors";
import { syncCurrentUser } from "@/server/services/users";
import {
  canAgencyRoleAccess,
  canUserAccessClient,
  type AgencyRole,
} from "@/server/access-policy";

export async function requireAgencyRole(...allowedRoles: AgencyRole[]) {
  const user = await syncCurrentUser();

  if (
    !user ||
    !canAgencyRoleAccess(user.agencyRole as AgencyRole | null, allowedRoles)
  ) {
    throw new ForbiddenError();
  }

  return user;
}

export async function requireClientAccess(clientId: string) {
  const user = await syncCurrentUser();

  if (!user) {
    throw new ForbiddenError();
  }

  const [membership, assignment] = await Promise.all([
    db.clientMembership.findUnique({
      where: {
        userId_clientId: {
          userId: user.id,
          clientId,
        },
      },
    }),
    db.clientAssignment.findUnique({
      where: {
        userId_clientId: {
          userId: user.id,
          clientId,
        },
      },
    }),
  ]);

  const allowed = canUserAccessClient({
    agencyRole: user.agencyRole as AgencyRole | null,
    hasMembership: membership !== null,
    hasAssignment: assignment !== null,
  });

  if (!allowed) {
    throw new ForbiddenError();
  }

  return user;
}
