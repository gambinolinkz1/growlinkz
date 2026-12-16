import "server-only";

import { db } from "@/server/db";
import { ForbiddenError } from "@/server/errors";
import { syncCurrentUser } from "@/server/services/users";
import {
  canAgencyRoleAccess,
  canUserAccessClient,
  canViewPortalPage,
  requireSection,
  type AdminSection,
  type AgencyRole,
  type PortalPage,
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

/** The signed-in team member, if their role may open this admin section. */
export async function requireAdminSection(section: AdminSection) {
  return requireSection(await syncCurrentUser(), section);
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

/** requireClientAccess, plus the page itself for team members previewing it. */
export async function requirePortalAccess(clientId: string, page: PortalPage) {
  const user = await requireClientAccess(clientId);
  if (!canViewPortalPage(user.agencyRole, page)) throw new ForbiddenError();
  return user;
}

/** For admin work on one client: the section, then that client. */
export async function requireAdminClient(
  clientId: string,
  section: AdminSection = "clients",
) {
  requireSection(await syncCurrentUser(), section);
  return requireClientAccess(clientId);
}
