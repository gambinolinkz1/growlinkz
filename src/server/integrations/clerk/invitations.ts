import "server-only";

import { clerkClient } from "@clerk/nextjs/server";

import { IntegrationError } from "@/server/errors";

function failed(action: string, error: unknown) {
  return new IntegrationError(
    "clerk",
    `${action}: ${error instanceof Error ? error.name : "unknown"}`,
  );
}

/** Clerk emails the link. Works for people who already have an account too. */
export async function sendInvitation(
  emailAddress: string,
  redirectUrl: string,
) {
  try {
    const clerk = await clerkClient();
    const invitation = await clerk.invitations.createInvitation({
      emailAddress,
      redirectUrl,
      ignoreExisting: true,
    });
    return invitation.id;
  } catch (error) {
    throw failed("createInvitation", error);
  }
}

export async function revokeInvitation(invitationId: string) {
  try {
    const clerk = await clerkClient();
    await clerk.invitations.revokeInvitation(invitationId);
  } catch (error) {
    throw failed("revokeInvitation", error);
  }
}
