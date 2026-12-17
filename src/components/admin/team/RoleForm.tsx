"use client";

import { useActionState } from "react";

import { saveTeamRole } from "@/app/_actions/team";
import { control } from "@/components/admin/orders/form-styles";
import { FormMessage } from "@/components/shell/FormMessage";
import type { AgencyRole } from "@/generated/prisma/client";
import { TEAM_ROLE_KEYS, TEAM_ROLES } from "@/lib/team-roles";

export function RoleForm({
  userId,
  name,
  role,
}: {
  userId: string;
  name: string;
  role: AgencyRole;
}) {
  const [state, action, saving] = useActionState(saveTeamRole, null);
  return (
    <form action={action} className="flex flex-col gap-1">
      <input type="hidden" name="userId" value={userId} />
      <div className="flex items-center gap-2">
        <select
          name="role"
          defaultValue={role}
          aria-label={`Role for ${name}`}
          className={`${control} w-auto min-w-[132px]`}
        >
          {TEAM_ROLE_KEYS.map((key) => (
            <option key={key} value={key}>
              {TEAM_ROLES[key].label}
            </option>
          ))}
        </select>
        <button
          type="submit"
          disabled={saving}
          className="min-h-11 cursor-pointer px-1 text-sm font-semibold text-green hover:text-green-dark disabled:opacity-70"
        >
          {saving ? "Saving…" : "Save"}
          <span className="sr-only"> role for {name}</span>
        </button>
      </div>
      <FormMessage state={state} />
    </form>
  );
}
