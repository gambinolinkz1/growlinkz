import { describe, expect, it } from "vitest";

import {
  ADMIN_SECTIONS,
  canAccessOrderType,
  canAccessSection,
  canAgencyRoleAccess,
  canUserAccessClient,
  isAgencyUser,
  requireSection,
  type AdminSection,
  type AgencyRole,
} from "./access-policy";
import { ForbiddenError } from "./errors";

describe("agency role access", () => {
  it("allows an explicitly permitted role", () => {
    expect(canAgencyRoleAccess("MANAGER", ["OWNER", "MANAGER"])).toBe(true);
  });

  it("rejects missing and unlisted roles", () => {
    expect(canAgencyRoleAccess(null, ["OWNER"])).toBe(false);
    expect(canAgencyRoleAccess("CREATOR", ["OWNER", "MANAGER"])).toBe(false);
  });
});

describe("client access", () => {
  it("allows owners across all clients", () => {
    expect(
      canUserAccessClient({
        agencyRole: "OWNER",
        hasMembership: false,
        hasAssignment: false,
      }),
    ).toBe(true);
  });

  it("requires an assignment for agency team roles", () => {
    expect(
      canUserAccessClient({
        agencyRole: "MANAGER",
        hasMembership: false,
        hasAssignment: false,
      }),
    ).toBe(false);
    expect(
      canUserAccessClient({
        agencyRole: "CREATOR",
        hasMembership: false,
        hasAssignment: true,
      }),
    ).toBe(true);
  });

  it("allows a client owner or member by membership", () => {
    expect(
      canUserAccessClient({
        agencyRole: null,
        hasMembership: true,
        hasAssignment: false,
      }),
    ).toBe(true);
  });
});

describe("client data denied", () => {
  it.each(["LAWYER", "DESIGNER"] as const)(
    "denies %s even with an assignment or membership",
    (agencyRole) => {
      expect(
        canUserAccessClient({
          agencyRole,
          hasMembership: true,
          hasAssignment: true,
        }),
      ).toBe(false);
    },
  );

  it("denies a client user without a membership", () => {
    expect(
      canUserAccessClient({
        agencyRole: null,
        hasMembership: false,
        hasAssignment: false,
      }),
    ).toBe(false);
    expect(
      canUserAccessClient({
        agencyRole: null,
        hasMembership: false,
        hasAssignment: true,
      }),
    ).toBe(false);
  });
});

describe("admin access for client users", () => {
  const clientUser = { agencyRole: null };

  it("is not an agency user", () => {
    expect(isAgencyUser(clientUser)).toBe(false);
    expect(isAgencyUser({ agencyRole: "LAWYER" })).toBe(true);
  });

  it.each(ADMIN_SECTIONS)("is denied the %s section", (section) => {
    expect(canAccessSection(null, section)).toBe(false);
    expect(() => requireSection(clientUser, section)).toThrow(ForbiddenError);
  });

  it("denies a missing user", () => {
    expect(() => requireSection(null, "clients")).toThrow(ForbiddenError);
  });
});

describe("requireSection by role", () => {
  const allowed: Record<AgencyRole, readonly AdminSection[]> = {
    OWNER: ADMIN_SECTIONS,
    MANAGER: ["clients", "inbox", "ads", "leads", "reports"],
    CREATOR: ["studio", "calendar"],
    LAWYER: ["orders"],
    DESIGNER: ["orders"],
  };

  const cases = (Object.keys(allowed) as AgencyRole[]).flatMap((role) =>
    ADMIN_SECTIONS.map(
      (section) => [role, section, allowed[role].includes(section)] as const,
    ),
  );

  it.each(cases)("%s → %s allowed: %s", (agencyRole, section, expected) => {
    const user = { id: "u1", agencyRole };
    expect(canAccessSection(agencyRole, section)).toBe(expected);
    if (expected) {
      expect(requireSection(user, section)).toBe(user);
    } else {
      expect(() => requireSection(user, section)).toThrow(ForbiddenError);
    }
  });
});

describe("service order types", () => {
  it("limits DESIGNER to LOGO and CARDS", () => {
    expect(canAccessOrderType("DESIGNER", "LOGO")).toBe(true);
    expect(canAccessOrderType("DESIGNER", "CARDS")).toBe(true);
    expect(canAccessOrderType("DESIGNER", "REGISTRATION")).toBe(false);
    expect(canAccessOrderType("DESIGNER", "SCUML")).toBe(false);
  });

  it("limits LAWYER to REGISTRATION and SCUML", () => {
    expect(canAccessOrderType("LAWYER", "REGISTRATION")).toBe(true);
    expect(canAccessOrderType("LAWYER", "SCUML")).toBe(true);
    expect(canAccessOrderType("LAWYER", "LOGO")).toBe(false);
  });

  it("allows OWNER every type and denies the rest", () => {
    for (const type of ["REGISTRATION", "SCUML", "LOGO", "CARDS"] as const) {
      expect(canAccessOrderType("OWNER", type)).toBe(true);
      expect(canAccessOrderType("MANAGER", type)).toBe(false);
      expect(canAccessOrderType("CREATOR", type)).toBe(false);
      expect(canAccessOrderType(null, type)).toBe(false);
    }
  });
});
