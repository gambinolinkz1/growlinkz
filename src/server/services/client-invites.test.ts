import { beforeEach, describe, expect, it, vi } from "vitest";

const { db, sendInvitation, revokeInvitation, currentUser } = vi.hoisted(
  () => ({
    db: {
      $transaction: vi.fn(),
      user: { findUnique: vi.fn(), update: vi.fn(), create: vi.fn() },
      clientInvite: {
        findUnique: vi.fn(),
        findFirst: vi.fn(),
        findMany: vi.fn(),
        upsert: vi.fn(),
        updateMany: vi.fn(),
        deleteMany: vi.fn(),
      },
      clientMembership: { upsert: vi.fn(), deleteMany: vi.fn() },
      auditLog: { create: vi.fn() },
    },
    sendInvitation: vi.fn(),
    revokeInvitation: vi.fn(),
    currentUser: vi.fn(),
  }),
);
vi.mock("server-only", () => ({}));
vi.mock("@/server/db", () => ({ db }));
vi.mock("@sentry/nextjs", () => ({ captureException: vi.fn() }));
vi.mock("@clerk/nextjs/server", () => ({ currentUser }));
vi.mock("@/server/integrations/clerk/invitations", () => ({
  sendInvitation,
  revokeInvitation,
}));

import { GET as openInvite } from "@/app/invite/route";
import { NotFoundError } from "@/server/errors";

import { inviteToClient, removeMember, withdrawInvite } from "./client-invites";
import { syncCurrentUser } from "./users";

const input = {
  clientId: "client_a",
  email: "esther@verity.test",
  role: "CLIENT_OWNER" as const,
};

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("OWNER_EMAILS", "");
  db.$transaction.mockImplementation((work: unknown) =>
    typeof work === "function" ? work(db) : Promise.all(work as unknown[]),
  );
  db.clientInvite.upsert.mockResolvedValue({ id: "invite_1" });
  db.clientInvite.findMany.mockResolvedValue([]);
  db.clientInvite.updateMany.mockResolvedValue({ count: 1 });
  sendInvitation.mockResolvedValue("inv_clerk");
  return () => vi.unstubAllEnvs();
});

describe("inviting", () => {
  it("saves the invite and has Clerk email a link to /invite", async () => {
    await inviteToClient("owner_1", input);
    expect(db.clientInvite.upsert.mock.calls[0][0].create).toEqual({
      ...input,
      invitedByUserId: "owner_1",
    });
    expect(sendInvitation).toHaveBeenCalledWith(
      input.email,
      expect.stringMatching(/\/invite$/),
    );
    expect(db.clientInvite.updateMany).toHaveBeenCalledWith({
      where: { id: "invite_1" },
      data: { clerkInvitationId: "inv_clerk" },
    });
    // Access is given at sign-in, never here.
    expect(db.clientMembership.upsert).not.toHaveBeenCalled();
  });

  it("refuses the team, and people who already have access", async () => {
    db.user.findUnique.mockResolvedValue({
      agencyRole: "LAWYER",
      memberships: [],
    });
    await expect(inviteToClient("owner_1", input)).rejects.toThrow("team");
    db.user.findUnique.mockResolvedValue({
      agencyRole: null,
      memberships: [{}],
    });
    await expect(inviteToClient("owner_1", input)).rejects.toThrow(
      "already has access",
    );
    expect(sendInvitation).not.toHaveBeenCalled();
  });

  it("replaces the old link when someone is invited again", async () => {
    db.clientInvite.findUnique.mockResolvedValue({
      clerkInvitationId: "inv_old",
    });
    await inviteToClient("owner_1", input);
    expect(revokeInvitation).toHaveBeenCalledWith("inv_old");
  });

  it("keeps the invite and says so when the email fails", async () => {
    sendInvitation.mockRejectedValue(new Error("clerk down"));
    await expect(inviteToClient("owner_1", input)).rejects.toThrow(
      "the email didn’t go out",
    );
    expect(db.clientInvite.upsert).toHaveBeenCalled();
  });

  it("withdraws only this client's open invites", async () => {
    db.clientInvite.findFirst.mockResolvedValue(null);
    await expect(
      withdrawInvite("owner_1", { clientId: "client_a", inviteId: "of_b" }),
    ).rejects.toThrow(NotFoundError);
    expect(db.clientInvite.findFirst.mock.calls[0][0].where).toEqual({
      id: "of_b",
      clientId: "client_a",
      acceptedAt: null,
    });
    expect(db.clientInvite.deleteMany).not.toHaveBeenCalled();
  });

  it("removes only this client's members", async () => {
    db.clientMembership.deleteMany.mockResolvedValue({ count: 0 });
    await expect(
      removeMember("owner_1", { clientId: "client_a", membershipId: "of_b" }),
    ).rejects.toThrow(NotFoundError);
    expect(db.clientMembership.deleteMany).toHaveBeenCalledWith({
      where: { id: "of_b", clientId: "client_a" },
    });
  });
});

describe("first sign-in", () => {
  const email = (emailAddress: string, status = "verified") => ({
    emailAddress,
    verification: { status },
  });
  function signIn(
    emails: ReturnType<typeof email>[],
    agencyRole: "OWNER" | null = null,
  ) {
    currentUser.mockResolvedValue({
      id: "clerk_1",
      firstName: "Esther",
      lastName: null,
      primaryEmailAddress: emails[0],
      emailAddresses: emails,
    });
    db.user.findUnique.mockResolvedValue({
      id: "user_1",
      clerkId: "clerk_1",
      email: emails[0].emailAddress.toLowerCase(),
      name: "Esther",
      agencyRole,
    });
    return syncCurrentUser();
  }

  it("turns an invite for a verified email into a membership", async () => {
    db.clientInvite.findMany.mockResolvedValue([
      { id: "invite_1", clientId: "client_a", role: "CLIENT_OWNER" },
    ]);
    await signIn([email("Esther@Verity.test")]);
    expect(db.clientInvite.findMany.mock.calls[0][0].where).toEqual({
      email: { in: ["esther@verity.test"] },
      acceptedAt: null,
    });
    expect(db.clientMembership.upsert).toHaveBeenCalledWith({
      where: {
        userId_clientId: { userId: "user_1", clientId: "client_a" },
      },
      create: { userId: "user_1", clientId: "client_a", role: "CLIENT_OWNER" },
      update: { role: "CLIENT_OWNER" },
    });
  });

  it("never looks up an address that isn't verified", async () => {
    await signIn([
      email("ada@example.com"),
      email("esther@verity.test", "unverified"),
    ]);
    expect(db.clientInvite.findMany.mock.calls[0][0].where.email).toEqual({
      in: ["ada@example.com"],
    });
  });

  it("gives an unverified primary email nothing at all", async () => {
    await expect(
      signIn([email("esther@verity.test", "unverified")]),
    ).resolves.toBeNull();
    expect(db.clientInvite.findMany).not.toHaveBeenCalled();
  });

  it("works once: a used or withdrawn invite gives no access", async () => {
    db.clientInvite.findMany.mockResolvedValue([
      { id: "invite_1", clientId: "client_a", role: "CLIENT_OWNER" },
    ]);
    db.clientInvite.updateMany.mockResolvedValue({ count: 0 });
    await signIn([email("esther@verity.test")]);
    expect(db.clientMembership.upsert).not.toHaveBeenCalled();
  });

  it("leaves the team alone", async () => {
    await signIn([email("boss@growlinkz.test")], "OWNER");
    expect(db.clientInvite.findMany).not.toHaveBeenCalled();
  });
});

describe("/invite", () => {
  it.each([
    ["sign_up", "/sign-up?__clerk_ticket=t&__clerk_status=sign_up"],
    ["sign_in", "/sign-in?__clerk_ticket=t&__clerk_status=sign_in"],
    ["complete", "/portal"],
  ])("%s goes to %s", async (status, location) => {
    const response = await openInvite(
      new Request(
        `https://growlinkz.test/invite?__clerk_ticket=t&__clerk_status=${status}`,
      ),
    );
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe(location);
  });
});
