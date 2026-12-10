import { describe, expect, it } from "vitest";

import type { AgencyRole } from "@/server/access-policy";

import {
  canAssignLawyer,
  canSeeOrder,
  canSetStatus,
  canViewDocuments,
  visibleOrdersWhere,
} from "./order-access-logic";

const viewer = (agencyRole: AgencyRole | null, id = "user_1") => ({
  id,
  agencyRole,
});
const assignedTo = (assignedLawyerId: string | null) => ({ assignedLawyerId });

describe("order access", () => {
  it("lets the OWNER see every order and a LAWYER only their own", () => {
    expect(visibleOrdersWhere(viewer("OWNER"))).toEqual({});
    expect(visibleOrdersWhere(viewer("LAWYER", "law_1"))).toEqual({
      assignedLawyerId: "law_1",
    });
    expect(canSeeOrder(viewer("LAWYER", "law_1"), assignedTo("law_1"))).toBe(
      true,
    );
    expect(canSeeOrder(viewer("LAWYER", "law_1"), assignedTo("law_2"))).toBe(
      false,
    );
    expect(canSeeOrder(viewer("LAWYER", "law_1"), assignedTo(null))).toBe(
      false,
    );
  });

  it("shows no orders to any other role", () => {
    for (const role of ["MANAGER", "CREATOR", "DESIGNER", null] as const) {
      expect(visibleOrdersWhere(viewer(role))).toBeNull();
      expect(canSeeOrder(viewer(role), assignedTo("user_1"))).toBe(false);
    }
  });

  it("opens documents for the OWNER and the assigned lawyer only", () => {
    expect(canViewDocuments(viewer("OWNER"), assignedTo("law_1"))).toBe(true);
    expect(
      canViewDocuments(viewer("LAWYER", "law_1"), assignedTo("law_1")),
    ).toBe(true);
    expect(
      canViewDocuments(viewer("LAWYER", "law_2"), assignedTo("law_1")),
    ).toBe(false);
    expect(canViewDocuments(viewer("MANAGER"), assignedTo("user_1"))).toBe(
      false,
    );
    expect(canViewDocuments(viewer("DESIGNER"), assignedTo("user_1"))).toBe(
      false,
    );
  });

  it("keeps assigning, refunds and cancellations for the OWNER", () => {
    expect(canAssignLawyer(viewer("OWNER"))).toBe(true);
    expect(canAssignLawyer(viewer("LAWYER"))).toBe(false);
    expect(canSetStatus(viewer("LAWYER"), "NAME_FILED")).toBe(true);
    expect(canSetStatus(viewer("LAWYER"), "REFUNDED")).toBe(false);
    expect(canSetStatus(viewer("LAWYER"), "CANCELLED")).toBe(false);
    expect(canSetStatus(viewer("OWNER"), "REFUNDED")).toBe(true);
  });
});
