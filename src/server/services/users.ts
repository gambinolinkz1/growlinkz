import "server-only";

import { currentUser } from "@clerk/nextjs/server";

import { db } from "@/server/db";
import { parseOwnerEmails, syncUser } from "@/server/services/user-sync";

export async function syncCurrentUser() {
  const clerkUser = await currentUser();

  if (!clerkUser) {
    return null;
  }

  const primaryEmail = clerkUser.primaryEmailAddress;
  // Only a verified email may link to an existing row or grant OWNER.
  if (!primaryEmail || primaryEmail.verification?.status !== "verified") {
    return null;
  }

  const email = primaryEmail.emailAddress;
  const name =
    [clerkUser.firstName, clerkUser.lastName]
      .filter(Boolean)
      .join(" ")
      .trim() || email;

  return syncUser(
    db,
    { clerkId: clerkUser.id, email, name },
    parseOwnerEmails(process.env.OWNER_EMAILS),
  );
}
