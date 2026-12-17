"use client";

import { sendTeamInvite } from "@/app/_actions/team";
import {
  control,
  field,
  primaryButton,
} from "@/components/admin/orders/form-styles";
import { FormMessage } from "@/components/shell/FormMessage";
import { useSavedForm } from "@/hooks/use-saved-form";
import { TEAM_ROLE_KEYS, TEAM_ROLES } from "@/lib/team-roles";

export function InviteForm() {
  const { state, saving, form } = useSavedForm(sendTeamInvite, {
    clear: true,
  });
  return (
    <form {...form} className="flex flex-wrap items-end gap-3">
      <label className={`${field} flex-[2_1_220px]`}>
        Email
        <input
          type="email"
          name="email"
          required
          maxLength={200}
          className={control}
        />
      </label>
      <label className={`${field} flex-[1_1_150px]`}>
        Role
        <select name="role" defaultValue="MANAGER" className={control}>
          {TEAM_ROLE_KEYS.map((key) => (
            <option key={key} value={key}>
              {TEAM_ROLES[key].label}
            </option>
          ))}
        </select>
      </label>
      <button type="submit" disabled={saving} className={primaryButton}>
        {saving ? "Sending…" : "Send invite"}
      </button>
      <p className="basis-full text-[13px] text-muted-foreground">
        They get the role the first time they sign in with this email, once it’s
        verified. Signing up with Google works too.
      </p>
      <div className="basis-full">
        <FormMessage state={state} />
      </div>
    </form>
  );
}
