import type { AgencyRole } from "@/generated/prisma/client";

export type TeamTarget = {
  id: string;
  email: string;
  agencyRole: AgencyRole | null;
};

/**
 * Why the OWNER may not make this change, or null. `role` is the new role;
 * null deactivates. The team must always keep an OWNER, and owners listed in
 * OWNER_EMAILS get the role back on every sign-in, so they aren't changed here.
 */
export function teamChangeProblem(input: {
  actorId: string;
  target: TeamTarget;
  role: AgencyRole | null;
  ownerEmails: ReadonlySet<string>;
  /** OWNERs other than the target. */
  otherOwners: number;
}): string | null {
  const { actorId, target, role, ownerEmails, otherOwners } = input;
  if (target.id === actorId) {
    return "You can’t change your own role or deactivate yourself.";
  }
  if (ownerEmails.has(target.email)) {
    return "This owner is set in OWNER_EMAILS. Change it there.";
  }
  if (target.agencyRole === "OWNER" && role !== "OWNER" && otherOwners < 1) {
    return "The team needs at least one owner.";
  }
  return null;
}
