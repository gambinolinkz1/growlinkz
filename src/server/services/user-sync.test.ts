import { beforeEach, describe, expect, it } from "vitest";

import { Prisma, type User } from "@/generated/prisma/client";

import { parseOwnerEmails, syncUser, type UserSyncDb } from "./user-sync";

type Where = { id?: string; clerkId?: string; email?: string };

function createFakeDb(initial: User[] = []) {
  const rows = [...initial];
  const writes: string[] = [];
  const find = (where: Where) =>
    rows.find(
      (row) =>
        (where.id !== undefined && row.id === where.id) ||
        (where.clerkId !== undefined && row.clerkId === where.clerkId) ||
        (where.email !== undefined && row.email === where.email),
    ) ?? null;

  const user = {
    findUnique: async ({ where }: { where: Where }) => find(where),
    create: async ({ data }: { data: Partial<User> }) => {
      writes.push("create");
      const row = {
        id: `user_${rows.length + 1}`,
        agencyRole: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        ...data,
      } as User;
      rows.push(row);
      return row;
    },
    update: async ({ where, data }: { where: Where; data: Partial<User> }) => {
      writes.push("update");
      const row = find(where);
      if (!row) throw new Error("not found");
      Object.assign(row, data);
      return row;
    },
  };

  return { db: { user } as unknown as UserSyncDb, rows, writes };
}

function makeUser(overrides: Partial<User>): User {
  return {
    id: "user_seed",
    clerkId: "clerk_seed",
    email: "someone@example.com",
    name: "Someone",
    agencyRole: null,
    lastSignInAt: null,
    deactivatedAt: null,
    deactivatedRole: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

const noOwners = new Set<string>();

describe("parseOwnerEmails", () => {
  it("splits, trims, lowercases and drops blanks", () => {
    expect([...parseOwnerEmails(" A@x.com, b@Y.com ,,")]).toEqual([
      "a@x.com",
      "b@y.com",
    ]);
    expect(parseOwnerEmails(undefined).size).toBe(0);
  });
});

describe("syncUser", () => {
  let fake: ReturnType<typeof createFakeDb>;

  beforeEach(() => {
    fake = createFakeDb();
  });

  it("creates a new user when neither clerkId nor email match", async () => {
    const user = await syncUser(
      fake.db,
      { clerkId: "clerk_1", email: "New@Example.com", name: "New" },
      noOwners,
    );
    expect(user.email).toBe("new@example.com");
    expect(user.agencyRole).toBeNull();
    expect(fake.rows).toHaveLength(1);
  });

  it("uses the other request's row when two first visits race", async () => {
    fake.db.user.create = (async () => {
      fake.rows.push(makeUser({ clerkId: "clerk_1", email: "new@x.com" }));
      throw new Prisma.PrismaClientKnownRequestError("taken", {
        code: "P2002",
        clientVersion: "test",
      });
    }) as unknown as typeof fake.db.user.create;
    const user = await syncUser(
      fake.db,
      { clerkId: "clerk_1", email: "new@x.com", name: "New" },
      noOwners,
    );
    expect(user.clerkId).toBe("clerk_1");
    expect(fake.rows).toHaveLength(1);
  });

  it("finds an existing user by clerkId", async () => {
    fake = createFakeDb([makeUser({ clerkId: "clerk_1", email: "old@x.com" })]);
    const user = await syncUser(
      fake.db,
      { clerkId: "clerk_1", email: "new@x.com", name: "Someone" },
      noOwners,
    );
    expect(user.id).toBe("user_seed");
    expect(user.email).toBe("new@x.com");
    expect(fake.rows).toHaveLength(1);
  });

  it("links the clerkId to an existing row with the same email", async () => {
    fake = createFakeDb([
      makeUser({ clerkId: "clerk_seed_manager", email: "manager@x.com" }),
    ]);
    const user = await syncUser(
      fake.db,
      { clerkId: "clerk_real", email: "Manager@x.com", name: "Manager" },
      noOwners,
    );
    expect(user.id).toBe("user_seed");
    expect(user.clerkId).toBe("clerk_real");
    expect(fake.rows).toHaveLength(1);
  });

  it("grants OWNER to emails in OWNER_EMAILS", async () => {
    const owners = parseOwnerEmails("boss@x.com");
    const created = await syncUser(
      fake.db,
      { clerkId: "clerk_1", email: "boss@x.com", name: "Boss" },
      owners,
    );
    expect(created.agencyRole).toBe("OWNER");

    fake = createFakeDb([
      makeUser({ email: "boss@x.com", agencyRole: "MANAGER" }),
    ]);
    const linked = await syncUser(
      fake.db,
      { clerkId: "clerk_2", email: "boss@x.com", name: "Someone" },
      owners,
    );
    expect(linked.agencyRole).toBe("OWNER");
  });

  it("does not grant OWNER to other emails", async () => {
    const user = await syncUser(
      fake.db,
      { clerkId: "clerk_1", email: "client@x.com", name: "Client" },
      parseOwnerEmails("boss@x.com"),
    );
    expect(user.agencyRole).toBeNull();
  });

  it("does not write when email and name are unchanged", async () => {
    fake = createFakeDb([makeUser({ clerkId: "clerk_1" })]);
    await syncUser(
      fake.db,
      { clerkId: "clerk_1", email: "someone@example.com", name: "Someone" },
      noOwners,
    );
    expect(fake.writes).toEqual([]);
  });

  it("writes when the name changed", async () => {
    fake = createFakeDb([makeUser({ clerkId: "clerk_1" })]);
    const user = await syncUser(
      fake.db,
      { clerkId: "clerk_1", email: "someone@example.com", name: "Renamed" },
      noOwners,
    );
    expect(fake.writes).toEqual(["update"]);
    expect(user.name).toBe("Renamed");
  });

  it("does not write for an existing owner with unchanged details", async () => {
    fake = createFakeDb([
      makeUser({
        clerkId: "clerk_1",
        email: "boss@x.com",
        agencyRole: "OWNER",
      }),
    ]);
    await syncUser(
      fake.db,
      { clerkId: "clerk_1", email: "boss@x.com", name: "Someone" },
      parseOwnerEmails("boss@x.com"),
    );
    expect(fake.writes).toEqual([]);
  });

  it("saves Clerk's last sign-in once per sign-in", async () => {
    const at = new Date("2026-12-17T08:00:00Z");
    fake = createFakeDb([makeUser({ clerkId: "clerk_1" })]);
    const identity = {
      clerkId: "clerk_1",
      email: "someone@example.com",
      name: "Someone",
      lastSignInAt: at,
    };
    const user = await syncUser(fake.db, identity, noOwners);
    expect(user.lastSignInAt).toEqual(at);
    // The same sign-in on the next page: nothing to write.
    await syncUser(
      fake.db,
      { ...identity, lastSignInAt: new Date(at) },
      noOwners,
    );
    expect(fake.writes).toEqual(["update"]);
  });

  it("gives an OWNER_EMAILS owner the role back, even if deactivated", async () => {
    fake = createFakeDb([
      makeUser({
        clerkId: "clerk_1",
        email: "boss@x.com",
        deactivatedAt: new Date(),
        deactivatedRole: "MANAGER",
      }),
    ]);
    const user = await syncUser(
      fake.db,
      { clerkId: "clerk_1", email: "boss@x.com", name: "Someone" },
      parseOwnerEmails("boss@x.com"),
    );
    expect(user).toMatchObject({
      agencyRole: "OWNER",
      deactivatedAt: null,
      deactivatedRole: null,
    });
  });
});
