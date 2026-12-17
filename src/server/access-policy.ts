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
  "team",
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

export type ClientViewer = { id: string; agencyRole: AgencyRole | null };

/**
 * A `where` for the clients this person may see: the same rule as
 * canUserAccessClient, for lists.
 */
export function clientScope(viewer: ClientViewer) {
  switch (viewer.agencyRole) {
    case "OWNER":
      return {};
    case "MANAGER":
    case "CREATOR":
      return { assignments: { some: { userId: viewer.id } } };
    case null:
      return { memberships: { some: { userId: viewer.id } } };
    default:
      return { id: { in: [] as string[] } };
  }
}

/** Portal pages, with the admin section a team member needs to preview them. */
const PORTAL_PAGES = {
  dashboard: "clients",
  website: "clients",
  content: "clients",
  connect: "clients",
  leads: "leads",
  ads: "ads",
  reports: "reports",
  billing: "settings",
} as const satisfies Record<string, AdminSection>;
export type PortalPage = keyof typeof PORTAL_PAGES;

/** Clients see every page. The team sees what their role sees in admin. */
export function canViewPortalPage(
  agencyRole: AgencyRole | null,
  page: PortalPage,
) {
  return (
    agencyRole === null || canAccessSection(agencyRole, PORTAL_PAGES[page])
  );
}
