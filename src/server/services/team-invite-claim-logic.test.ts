import { beforeEach, describe, expect, it, vi } from "vitest";

import { claimTeamInvite } from "./team-invite-claim-logic";

const NOW = new Date("2026-12-17T10:00:00Z");
const tx = {
  teamInvite: { updateMany: vi.fn() },
  user: { update: vi.fn() },
  auditLog: { create: vi.fn() },
};
const db = {
  teamInvite: { findFirst: vi.fn() },
  $transaction: vi.fn(async (run: (client: typeof tx) => unknown) => run(tx)),
};
const claim = (user: object, emails = ["new@x.com"]) =>
  claimTeamInvite(
    db as never,
    { id: "u1", agencyRole: null, deactivatedRole: null, ...user },
    emails,
    NOW,
  );

beforeEach(() => {
  vi.clearAllMocks();
  db.teamInvite.findFirst.mockResolvedValue({ id: "inv1", role: "LAWYER" });
  tx.teamInvite.updateMany.mockResolvedValue({ count: 1 });
});

describe("claimTeamInvite", () => {
  it("gives the invited role once, for a verified email", async () => {
    await expect(claim({})).resolves.toMatchObject({ agencyRole: "LAWYER" });
    expect(db.teamInvite.findFirst.mock.calls[0][0].where).toEqual({
      email: { in: ["new@x.com"] },
      acceptedAt: null,
    });
    expect(tx.teamInvite.updateMany).toHaveBeenCalledWith({
      where: { id: "inv1", acceptedAt: null },
      data: { acceptedAt: NOW },
    });
    expect(tx.user.update).toHaveBeenCalledWith({
      where: { id: "u1" },
      data: { agencyRole: "LAWYER" },
    });
    expect(tx.auditLog.create.mock.calls[0][0].data).toMatchObject({
      action: "team-invite.accepted",
    });
  });

  it("does nothing if someone else used the invite a moment ago", async () => {
    tx.teamInvite.updateMany.mockResolvedValue({ count: 0 });
    await expect(claim({})).resolves.toMatchObject({ agencyRole: null });
    expect(tx.user.update).not.toHaveBeenCalled();
  });

  it.each([
    ["someone already on the team", { agencyRole: "MANAGER" }, ["new@x.com"]],
    ["a deactivated team member", { deactivatedRole: "LAWYER" }, ["new@x.com"]],
    ["no verified email", {}, []],
  ])("leaves %s alone", async (_name, user, emails) => {
    await claim(user, emails);
    expect(db.teamInvite.findFirst).not.toHaveBeenCalled();
    expect(db.$transaction).not.toHaveBeenCalled();
  });
});
