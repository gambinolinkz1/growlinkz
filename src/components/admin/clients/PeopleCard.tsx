"use client";

import { useActionState } from "react";

import {
  cancelInvite,
  dropMember,
  sendInvite,
} from "@/app/_actions/client-admin";
import { Card } from "@/components/admin/orders/Card";
import {
  control,
  field,
  primaryButton,
} from "@/components/admin/orders/form-styles";
import { FormMessage } from "@/components/shell/FormMessage";
import { useSavedForm } from "@/hooks/use-saved-form";
import type { ClientRole } from "@/generated/prisma/client";
import type { ClientDetail } from "@/server/services/clients-admin";

const ROLES: Record<ClientRole, string> = {
  CLIENT_OWNER: "Owner",
  CLIENT_MEMBER: "Team member",
};

/** One button that removes one person or invite, and says whose. */
function RemoveButton({
  action,
  ids,
  label,
  who,
}: {
  action: typeof dropMember;
  ids: Record<string, string>;
  label: string;
  who: string;
}) {
  const [state, submit, removing] = useActionState(action, null);
  return (
    <form action={submit} className="flex flex-none flex-col items-end">
      {Object.entries(ids).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <button
        type="submit"
        disabled={removing}
        className="min-h-11 cursor-pointer text-sm font-semibold text-red-text disabled:opacity-70"
      >
        {label}
        <span className="sr-only"> {who}</span>
      </button>
      {state && !state.ok && <FormMessage state={state} />}
    </form>
  );
}

export function PeopleCard({
  client,
}: {
  client: Pick<ClientDetail, "id" | "memberships" | "invites">;
}) {
  const {
    state,
    saving: sending,
    form,
  } = useSavedForm(sendInvite, {
    clear: true,
  });
  const rows = [
    ...client.memberships.map((member) => ({
      id: member.id,
      title: member.user.name,
      detail: `${member.user.email} · ${ROLES[member.role]}`,
      remove: (
        <RemoveButton
          action={dropMember}
          ids={{ clientId: client.id, membershipId: member.id }}
          label="Remove"
          who={member.user.name}
        />
      ),
    })),
    ...client.invites.map((invite) => ({
      id: invite.id,
      title: invite.email,
      detail: `${ROLES[invite.role]} · ${
        invite.clerkInvitationId
          ? "Invited, hasn’t signed in yet"
          : "Email not sent. Invite them again"
      }`,
      remove: (
        <RemoveButton
          action={cancelInvite}
          ids={{ clientId: client.id, inviteId: invite.id }}
          label="Withdraw"
          who={`invitation to ${invite.email}`}
        />
      ),
    })),
  ];
  return (
    <Card title="People">
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Nobody can see this client’s portal yet.
        </p>
      ) : (
        <ul>
          {rows.map((row) => (
            <li
              key={row.id}
              className="flex items-center justify-between gap-3 border-t border-track py-1.5 first:border-t-0"
            >
              <div className="min-w-0 text-sm">
                <p className="font-semibold break-words">{row.title}</p>
                <p className="text-[13px] break-words text-muted-foreground">
                  {row.detail}
                </p>
              </div>
              {row.remove}
            </li>
          ))}
        </ul>
      )}
      <form
        {...form}
        className="mt-3 flex flex-wrap items-end gap-3 border-t border-border pt-4"
      >
        <input type="hidden" name="clientId" value={client.id} />
        <label className={`${field} flex-[2_1_200px]`}>
          Email
          <input
            type="email"
            name="email"
            required
            maxLength={200}
            className={control}
          />
        </label>
        <label className={`${field} flex-[1_1_130px]`}>
          Role
          <select name="role" className={control}>
            {Object.entries(ROLES).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" disabled={sending} className={primaryButton}>
          {sending ? "Sending…" : "Invite"}
        </button>
        <div className="basis-full">
          <FormMessage state={state} />
        </div>
      </form>
    </Card>
  );
}
