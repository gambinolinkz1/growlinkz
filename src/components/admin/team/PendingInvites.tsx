import { resendInvite, revokeInvite } from "@/app/_actions/team";
import { formatLagos } from "@/lib/lagos-time";
import type { TeamPage } from "@/server/services/team";

import { ActionButton } from "./ActionButton";
import { RolePill } from "./RolePill";

export function PendingInvites({ invites }: { invites: TeamPage["invites"] }) {
  if (invites.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No open invitations. People you invite show here until they sign in.
      </p>
    );
  }
  return (
    <ul>
      {invites.map((invite) => (
        <li
          key={invite.id}
          className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-track py-2 first:border-t-0"
        >
          <div className="min-w-0 text-sm">
            <p className="font-semibold break-all">{invite.email}</p>
            <p className="flex flex-wrap items-center gap-2 text-[13px] text-muted-foreground">
              <RolePill role={invite.role} />
              {invite.clerkInvitationId
                ? `Sent ${formatLagos(invite.updatedAt)}`
                : "Email not sent. Press Resend"}
            </p>
          </div>
          <div className="flex gap-4">
            <ActionButton
              action={resendInvite}
              ids={{ inviteId: invite.id }}
              label="Resend"
              who={`invitation to ${invite.email}`}
            />
            <ActionButton
              action={revokeInvite}
              ids={{ inviteId: invite.id }}
              label="Revoke"
              who={`invitation to ${invite.email}`}
              danger
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
