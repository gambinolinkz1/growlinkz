import { ForbiddenError } from "./errors";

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

export const ADMIN_SECTIONS = [
  "clients",
  "inbox",
  "studio",
  "calendar",
  "ads",
  "leads",
  "reports",
  "orders",
  "settings",
] as const;

export type AdminSection = (typeof ADMIN_SECTIONS)[number];

export type ServiceOrderType = "REGISTRATION" | "SCUML" | "LOGO" | "CARDS";

const SECTIONS_BY_ROLE: Record<AgencyRole, readonly AdminSection[]> = {
  OWNER: ADMIN_SECTIONS,
  MANAGER: ["clients", "inbox", "ads", "leads", "reports"],
  CREATOR: ["studio", "calendar"],
  LAWYER: ["orders"],
  DESIGNER: ["orders"],
};

const ORDER_TYPES_BY_ROLE: Partial<
  Record<AgencyRole, readonly ServiceOrderType[]>
> = {
  OWNER: ["REGISTRATION", "SCUML", "LOGO", "CARDS"],
  LAWYER: ["REGISTRATION", "SCUML"],
  DESIGNER: ["LOGO", "CARDS"],
};

export function isAgencyUser(user: { agencyRole: AgencyRole | null }) {
  return user.agencyRole !== null;
}

export function canAccessSection(
  agencyRole: AgencyRole | null,
  section: AdminSection,
) {
  return agencyRole !== null && SECTIONS_BY_ROLE[agencyRole].includes(section);
}

export function canAccessOrderType(
  agencyRole: AgencyRole | null,
  orderType: ServiceOrderType,
) {
  return (
    agencyRole !== null &&
    (ORDER_TYPES_BY_ROLE[agencyRole]?.includes(orderType) ?? false)
  );
}

/** Throws ForbiddenError unless the user's agency role may open `section`. */
export function requireSection<T extends { agencyRole: AgencyRole | null }>(
  user: T | null,
  section: AdminSection,
): T {
  if (!user || !canAccessSection(user.agencyRole, section)) {
    throw new ForbiddenError();
  }
  return user;
}
