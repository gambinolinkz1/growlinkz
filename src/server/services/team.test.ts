import { beforeEach, describe, expect, it, vi } from "vitest";

const { db, tx } = vi.hoisted(() => {
  const tx = {
    user: { findUnique: vi.fn(), count: vi.fn(), update: vi.fn() },
    auditLog: { create: vi.fn() },
  };
  return {
    tx,
    db: {
      $transaction: vi.fn(),
      user: { findMany: vi.fn(), findUnique: vi.fn(), updateMany: vi.fn() },
      teamInvite: { findMany: vi.fn() },
      client: { count: vi.fn() },
      auditLog: { create: vi.fn() },
    },
  };
});
vi.mock("server-only", () => ({}));
vi.mock("@/server/db", () => ({ db }));

import {
  changeTeamRole,
  deactivateMember,
  getTeamPage,
  reactivateMember,
} from "./team";

const NOW = new Date("2026-12-17T10:00:00Z");
const lawyer = { id: "u2", email: "law@x.com", agencyRole: "LAWYER" };

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("OWNER_EMAILS", "boss@x.com");
  db.$transaction.mockImplementation(async (run) =>
    typeof run === "function" ? run(tx) : Promise.all(run),
  );
  tx.user.findUnique.mockResolvedValue(lawyer);
  tx.user.count.mockResolvedValue(1);
  return () => vi.unstubAllEnvs();
});

describe("changeTeamRole", () => {
  it("saves the role and records before and after", async () => {
    await changeTeamRole("owner1", { userId: "u2", role: "DESIGNER" });
    expect(tx.user.update).toHaveBeenCalledWith({
      where: { id: "u2" },
      data: { agencyRole: "DESIGNER" },
    });
    expect(tx.auditLog.create.mock.calls[0][0].data).toEqual({
      actorUserId: "owner1",
      action: "team.role-changed",
      detail: { userId: "u2", before: "LAWYER", after: "DESIGNER" },
    });
    // Two owners removing each other at once can't both succeed.
    expect(db.$transaction.mock.calls[0][1]).toEqual({
      isolationLevel: "Serializable",
    });
  });

  it("refuses to demote the last owner", async () => {
    tx.user.findUnique.mockResolvedValue({ ...lawyer, agencyRole: "OWNER" });
    tx.user.count.mockResolvedValue(0);
    await expect(
      changeTeamRole("owner1", { userId: "u2", role: "MANAGER" }),
    ).rejects.toThrow("at least one owner");
    expect(tx.user.update).not.toHaveBeenCalled();
  });

  it("refuses your own role and OWNER_EMAILS owners", async () => {
    await expect(
      changeTeamRole("u2", { userId: "u2", role: "OWNER" }),
    ).rejects.toThrow("your own role");
    tx.user.findUnique.mockResolvedValue({
      id: "u3",
      email: "boss@x.com",
      agencyRole: "OWNER",
    });
    await expect(
      changeTeamRole("owner1", { userId: "u3", role: "MANAGER" }),
    ).rejects.toThrow("OWNER_EMAILS");
    expect(tx.user.update).not.toHaveBeenCalled();
  });

  it("is not found for someone off the team", async () => {
    tx.user.findUnique.mockResolvedValue({ ...lawyer, agencyRole: null });
    await expect(
      changeTeamRole("owner1", { userId: "u2", role: "MANAGER" }),
    ).rejects.toMatchObject({ name: "NotFoundError" });
  });
});

describe("deactivateMember and reactivateMember", () => {
  it("takes the role away but keeps it to give back", async () => {
    await deactivateMember("owner1", { userId: "u2" }, NOW);
    expect(tx.user.update).toHaveBeenCalledWith({
      where: { id: "u2" },
      data: { agencyRole: null, deactivatedRole: "LAWYER", deactivatedAt: NOW },
    });
    expect(tx.auditLog.create.mock.calls[0][0].data.action).toBe(
      "team.deactivated",
    );
  });

  it("never deactivates yourself", async () => {
    await expect(deactivateMember("u2", { userId: "u2" })).rejects.toThrow(
      "deactivate yourself",
    );
  });

  it("gives the role back", async () => {
    db.user.findUnique.mockResolvedValue({ deactivatedRole: "LAWYER" });
    await reactivateMember("owner1", { userId: "u2" });
    expect(db.user.updateMany).toHaveBeenCalledWith({
      where: { id: "u2", deactivatedRole: "LAWYER" },
      data: {
        agencyRole: "LAWYER",
        deactivatedRole: null,
        deactivatedAt: null,
      },
    });
    expect(db.auditLog.create.mock.calls[0][0].data.action).toBe(
      "team.reactivated",
    );
  });
});

it("getTeamPage marks you and the OWNER_EMAILS owners", async () => {
  db.user.findMany.mockResolvedValue([
    {
      id: "me",
      email: "me@x.com",
      assignments: [],
      _count: { assignedOrders: 0 },
    },
    {
      id: "u3",
      email: "boss@x.com",
      assignments: [{ client: { name: "Verity Homes" } }],
      _count: { assignedOrders: 2 },
    },
  ]);
  db.teamInvite.findMany.mockResolvedValue([]);
  db.client.count.mockResolvedValue(6);
  const { people, clientCount } = await getTeamPage("me");
  expect(clientCount).toBe(6);
  expect(people).toEqual([
    expect.objectContaining({ isYou: true, fromEnv: false, clients: [] }),
    expect.objectContaining({
      isYou: false,
      fromEnv: true,
      clients: ["Verity Homes"],
      openOrders: 2,
    }),
  ]);
  // Deactivated people are listed too, so they can be reactivated.
  expect(db.user.findMany.mock.calls[0][0].where).toEqual({
    OR: [{ agencyRole: { not: null } }, { deactivatedRole: { not: null } }],
  });
});
