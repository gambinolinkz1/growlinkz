import { describe, expect, it } from "vitest";

import { canAgencyRoleAccess, canUserAccessClient } from "./access-policy";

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
