import "server-only";

import { cache } from "react";
import { currentUser } from "@clerk/nextjs/server";

import { db } from "@/server/db";
import { claimInvites } from "@/server/services/invite-claim-logic";
import { claimTeamInvite } from "@/server/services/team-invite-claim-logic";
import {
  normalizeEmail,
  parseOwnerEmails,
  syncUser,
} from "@/server/services/user-sync";

const clerkUserOnce = cache(() => currentUser());

/** Every address Clerk has verified for the signed-in person, lowercase. */
export async function getVerifiedEmails() {
  const clerkUser = await clerkUserOnce();
  return (clerkUser?.emailAddresses ?? [])
    .filter((email) => email.verification?.status === "verified")
    .map((email) => normalizeEmail(email.emailAddress));
}

/** Signed in with Clerk, even if syncCurrentUser won't accept the email. */
export async function hasSession() {
  return (await clerkUserOnce()) !== null;
}

/** Once per page: the layout and the page both ask. */
export const syncCurrentUser = cache(async () => {
  const clerkUser = await clerkUserOnce();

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

  const synced = await syncUser(
    db,
    {
      clerkId: clerkUser.id,
      email,
      name,
      lastSignInAt: clerkUser.lastSignInAt
        ? new Date(clerkUser.lastSignInAt)
        : null,
    },
    parseOwnerEmails(process.env.OWNER_EMAILS),
  );
  const verified = await getVerifiedEmails();
  const now = new Date();
  // Team invites first: client invites are only for people off the team.
  const user = await claimTeamInvite(db, synced, verified, now);
  await claimInvites(db, user, verified, now);
  return user;
});
