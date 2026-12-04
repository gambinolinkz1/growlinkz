export type AgencyRole =
  "OWNER" | "MANAGER" | "CREATOR" | "LAWYER" | "DESIGNER";

export function canAgencyRoleAccess(
  agencyRole: AgencyRole | null,
  allowedRoles: readonly AgencyRole[],
) {
  return agencyRole !== null && allowedRoles.includes(agencyRole);
}

export function canUserAccessClient({
  agencyRole,
  hasMembership,
  hasAssignment,
}: {
  agencyRole: AgencyRole | null;
  hasMembership: boolean;
  hasAssignment: boolean;
}) {
  if (agencyRole === "OWNER") {
    return true;
  }

  if (agencyRole === "MANAGER" || agencyRole === "CREATOR") {
    return hasAssignment;
  }

  if (agencyRole === null) {
    return hasMembership;
  }

  return false;
}
