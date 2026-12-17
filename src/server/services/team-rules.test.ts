import { describe, expect, it } from "vitest";

import { teamChangeProblem } from "./team-rules";

const owner = { id: "u1", email: "owner@x.com", agencyRole: "OWNER" as const };
const lawyer = { id: "u2", email: "law@x.com", agencyRole: "LAWYER" as const };
const none = new Set<string>();

const problem = (changes: Partial<Parameters<typeof teamChangeProblem>[0]>) =>
  teamChangeProblem({
    actorId: "boss",
    target: lawyer,
    role: "DESIGNER",
    ownerEmails: none,
    otherOwners: 1,
    ...changes,
  });

describe("teamChangeProblem", () => {
  it("allows changing or deactivating someone else", () => {
    expect(problem({})).toBeNull();
    expect(problem({ role: null })).toBeNull();
    expect(problem({ target: owner, role: "MANAGER" })).toBeNull();
  });

  it("never lets you change or remove yourself", () => {
    expect(problem({ actorId: "u2" })).toMatch(/your own role/);
    expect(problem({ actorId: "u2", role: null })).toMatch(/yourself/);
  });

  it("keeps the last owner", () => {
    for (const role of ["MANAGER", null] as const) {
      expect(problem({ target: owner, role, otherOwners: 0 })).toMatch(
        /at least one owner/,
      );
    }
    // Still an owner afterwards, so nothing is lost.
    expect(
      problem({ target: owner, role: "OWNER", otherOwners: 0 }),
    ).toBeNull();
  });

  it("leaves owners from OWNER_EMAILS to the environment", () => {
    expect(
      problem({ target: owner, ownerEmails: new Set(["owner@x.com"]) }),
    ).toMatch(/OWNER_EMAILS/);
  });
});
