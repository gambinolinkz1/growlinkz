import { beforeEach, describe, expect, it, vi } from "vitest";

const { db, sendInvitation, revokeInvitation } = vi.hoisted(() => ({
  db: {
    $transaction: vi.fn(),
    user: { findUnique: vi.fn() },
    teamInvite: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      upsert: vi.fn(),
      updateMany: vi.fn(),
      deleteMany: vi.fn(),
    },
    auditLog: { create: vi.fn() },
  },
  sendInvitation: vi.fn(),
  revokeInvitation: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@sentry/nextjs", () => ({ captureException: vi.fn() }));
vi.mock("@/server/db", () => ({ db }));
vi.mock("@/server/integrations/clerk/invitations", () => ({
  sendInvitation,
  revokeInvitation,
}));

import {
  inviteToTeam,
  resendTeamInvite,
  revokeTeamInvite,
} from "./team-invites";

const input = { email: "new@x.com", role: "LAWYER" as const };

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("OWNER_EMAILS", "boss@x.com");
  vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://growlinkz.test");
  db.$transaction.mockImplementation((ops) => Promise.all(ops));
  db.user.findUnique.mockResolvedValue(null);
  db.teamInvite.findUnique.mockResolvedValue({ clerkInvitationId: "old" });
  db.teamInvite.upsert.mockResolvedValue({ id: "inv1" });
  sendInvitation.mockResolvedValue("new");
  return () => vi.unstubAllEnvs();
});

describe("inviteToTeam", () => {
  it("saves the invite, replaces the old link and emails a new one", async () => {
    await inviteToTeam("owner1", input);
    expect(db.teamInvite.upsert.mock.calls[0][0]).toMatchObject({
      where: { email: "new@x.com" },
      create: { email: "new@x.com", role: "LAWYER", invitedByUserId: "owner1" },
      update: { role: "LAWYER", acceptedAt: null, clerkInvitationId: null },
    });
    expect(db.auditLog.create.mock.calls[0][0].data).toEqual({
      actorUserId: "owner1",
      action: "team-invite.sent",
      detail: { inviteId: "inv1", role: "LAWYER" },
    });
    expect(revokeInvitation).toHaveBeenCalledWith("old");
    expect(sendInvitation).toHaveBeenCalledWith(
      "new@x.com",
      "https://growlinkz.test/invite",
    );
    expect(db.teamInvite.updateMany).toHaveBeenCalledWith({
      where: { id: "inv1", acceptedAt: null },
      data: { clerkInvitationId: "new" },
    });
  });

  it.each([
    ["an OWNER_EMAILS owner", "boss@x.com", null, "owner already"],
    [
      "someone on the team",
      "new@x.com",
      { agencyRole: "MANAGER" },
      "Change their role",
    ],
    [
      "someone deactivated",
      "new@x.com",
      { agencyRole: null, deactivatedRole: "LAWYER" },
      "Reactivate",
    ],
  ])("refuses %s", async (_name, email, existing, message) => {
    db.user.findUnique.mockResolvedValue(existing);
    await expect(inviteToTeam("owner1", { ...input, email })).rejects.toThrow(
      message,
    );
    expect(db.teamInvite.upsert).not.toHaveBeenCalled();
    expect(sendInvitation).not.toHaveBeenCalled();
  });

  it("keeps the invite and says so when Clerk's email fails", async () => {
    sendInvitation.mockRejectedValue(new Error("down"));
    await expect(inviteToTeam("owner1", input)).rejects.toThrow("Resend");
    expect(db.teamInvite.upsert).toHaveBeenCalled();
    expect(db.teamInvite.updateMany).not.toHaveBeenCalled();
  });
});

describe("open invites", () => {
  const open = {
    id: "inv1",
    email: "new@x.com",
    role: "LAWYER",
    clerkInvitationId: "old",
  };

  it("resends with the same role, as a resend", async () => {
    db.teamInvite.findFirst.mockResolvedValue(open);
    await expect(
      resendTeamInvite("owner1", { inviteId: "inv1" }),
    ).resolves.toBe("new@x.com");
    expect(sendInvitation).toHaveBeenCalledOnce();
    expect(db.auditLog.create.mock.calls[0][0].data.action).toBe(
      "team-invite.resent",
    );
  });

  it("revokes: deletes it, records it and kills the link", async () => {
    db.teamInvite.findFirst.mockResolvedValue(open);
    await revokeTeamInvite("owner1", { inviteId: "inv1" });
    expect(db.teamInvite.deleteMany).toHaveBeenCalledWith({
      where: { id: "inv1", acceptedAt: null },
    });
    expect(db.auditLog.create.mock.calls[0][0].data.action).toBe(
      "team-invite.revoked",
    );
    expect(revokeInvitation).toHaveBeenCalledWith("old");
  });

  it("is not found once used or revoked", async () => {
    db.teamInvite.findFirst.mockResolvedValue(null);
    await expect(
      revokeTeamInvite("owner1", { inviteId: "inv1" }),
    ).rejects.toMatchObject({ name: "NotFoundError" });
  });
});
