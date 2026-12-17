import { deactivate, reactivate } from "@/app/_actions/team";
import { formatLagos } from "@/lib/lagos-time";
import { TEAM_ROLES } from "@/lib/team-roles";
import type { TeamPage, TeamPerson } from "@/server/services/team";

import { ActionButton } from "./ActionButton";
import { RoleForm } from "./RoleForm";
import { RolePill } from "./RolePill";

function assignments(person: TeamPerson, clientCount: number) {
  if (!person.agencyRole) {
    return person.openOrders > 0
      ? `${person.openOrders} open orders still assigned: reassign them`
      : "—";
  }
  switch (person.agencyRole) {
    case "OWNER":
      return `All ${clientCount} clients`;
    case "LAWYER":
      return person.openOrders === 1
        ? "1 open order"
        : `${person.openOrders} open orders`;
    case "DESIGNER":
      return "Every paid logo and card order";
    default:
      return person.clients.length > 0
        ? person.clients.join(", ")
        : "No clients assigned yet";
  }
}

/** Why the role can't be changed here, or null. */
function locked(person: TeamPerson) {
  if (person.isYou) return "You";
  if (person.fromEnv) return "Set in OWNER_EMAILS";
  return null;
}

function RoleCell({ person }: { person: TeamPerson }) {
  if (!person.agencyRole) {
    return (
      <div className="flex flex-col items-start gap-1">
        {person.deactivatedRole && (
          <RolePill role={person.deactivatedRole} muted />
        )}
        <span className="text-[13px] text-muted-foreground">
          Deactivated
          {person.deactivatedAt &&
            ` ${formatLagos(person.deactivatedAt, "date")}`}
        </span>
      </div>
    );
  }
  const reason = locked(person);
  return reason ? (
    <div className="flex flex-col items-start gap-1">
      <RolePill role={person.agencyRole} />
      <span className="text-[13px] text-muted-foreground">{reason}</span>
    </div>
  ) : (
    <RoleForm userId={person.id} name={person.name} role={person.agencyRole} />
  );
}

function Actions({ person }: { person: TeamPerson }) {
  const ids = { userId: person.id };
  if (!person.agencyRole) {
    return (
      <ActionButton
        action={reactivate}
        ids={ids}
        label="Reactivate"
        who={person.name}
      />
    );
  }
  if (locked(person)) return null;
  return (
    <ActionButton
      action={deactivate}
      ids={ids}
      label="Deactivate"
      who={person.name}
      danger
    />
  );
}

export function TeamTable({ team }: { team: TeamPage }) {
  return (
    <div
      className="relative overflow-x-auto"
      role="region"
      aria-label="Team members"
      tabIndex={0}
    >
      <table className="w-full min-w-[860px] text-left text-sm">
        <thead className="bg-bg text-[13px] text-muted-foreground">
          <tr>
            <th className="px-5 py-3 font-semibold">Person</th>
            <th className="px-3 py-3 font-semibold">Role</th>
            <th className="px-3 py-3 font-semibold">Can access</th>
            <th className="px-3 py-3 font-semibold">Assignments</th>
            <th className="px-3 py-3 font-semibold">Last sign-in</th>
            <th className="px-5 py-3 font-semibold">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {team.people.map((person) => (
            <tr key={person.id} className="border-t border-track align-top">
              <td className="min-w-[220px] px-5 py-3">
                <p className="font-semibold break-words">{person.name}</p>
                <p className="text-[13px] [overflow-wrap:anywhere] text-muted-foreground">
                  {person.email}
                </p>
              </td>
              <td className="px-3 py-3">
                <RoleCell person={person} />
              </td>
              <td className="px-3 py-3 text-ink-2">
                {person.agencyRole
                  ? TEAM_ROLES[person.agencyRole].access
                  : "Nothing"}
              </td>
              <td className="px-3 py-3 text-ink-2">
                {assignments(person, team.clientCount)}
              </td>
              <td className="px-3 py-3 whitespace-nowrap text-ink-2">
                {person.lastSignInAt
                  ? formatLagos(person.lastSignInAt)
                  : "Never"}
              </td>
              <td className="px-5 py-1">
                <Actions person={person} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
