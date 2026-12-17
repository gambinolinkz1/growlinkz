import {
  Prisma,
  type PrismaClient,
  type User,
} from "@/generated/prisma/client";

export type UserSyncDb = {
  user: Pick<PrismaClient["user"], "findUnique" | "create" | "update">;
};

export type ClerkIdentity = {
  clerkId: string;
  email: string;
  name: string;
  /** Clerk's, when it has one. */
  lastSignInAt?: Date | null;
};

const sameTime = (a: Date | null, b: Date | null | undefined) =>
  (a?.getTime() ?? null) === (b?.getTime() ?? null);

/** OWNER_EMAILS always wins, even over a deactivation. */
const OWNER = {
  agencyRole: "OWNER" as const,
  deactivatedAt: null,
  deactivatedRole: null,
};

export function parseOwnerEmails(value: string | undefined) {
  return new Set(
    (value ?? "")
      .split(",")
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean),
  );
}

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

/**
 * Finds the User row for a Clerk identity: by clerkId first, then by email
 * (linking the clerkId to that row), otherwise creates one. Emails listed in
 * OWNER_EMAILS always get agencyRole OWNER.
 */
export async function syncUser(
  db: UserSyncDb,
  identity: ClerkIdentity,
  ownerEmails: ReadonlySet<string>,
): Promise<User> {
  const email = normalizeEmail(identity.email);
  const { clerkId, name } = identity;
  const lastSignInAt = identity.lastSignInAt ?? null;
  const isOwner = ownerEmails.has(email);

  const byClerkId = await db.user.findUnique({ where: { clerkId } });
  if (byClerkId) {
    const data = {
      ...(byClerkId.email !== email && { email }),
      ...(byClerkId.name !== name && { name }),
      ...(lastSignInAt &&
        !sameTime(byClerkId.lastSignInAt, lastSignInAt) && { lastSignInAt }),
      ...(isOwner && byClerkId.agencyRole !== "OWNER" && OWNER),
    };
    // Skip the write on the common path where nothing changed.
    if (Object.keys(data).length === 0) {
      return byClerkId;
    }
    return db.user.update({ where: { id: byClerkId.id }, data });
  }

  const byEmail = await db.user.findUnique({ where: { email } });
  if (byEmail) {
    return db.user.update({
      where: { id: byEmail.id },
      data: {
        clerkId,
        ...(byEmail.name !== name && { name }),
        ...(lastSignInAt && { lastSignInAt }),
        ...(isOwner && OWNER),
      },
    });
  }

  try {
    return await db.user.create({
      data: {
        clerkId,
        email,
        name,
        lastSignInAt,
        ...(isOwner && { agencyRole: "OWNER" }),
      },
    });
  } catch (error) {
    // Two first requests at once: the other one has just made this row.
    const raced =
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002";
    const row = raced && (await db.user.findUnique({ where: { clerkId } }));
    if (row) return row;
    throw error;
  }
}
