"use server";

import { revalidatePath } from "next/cache";

import {
  teamInviteIdSchema,
  teamInviteSchema,
  teamMemberSchema,
  teamRoleSchema,
} from "@/lib/validation/team";
import { requireAdminSection } from "@/server/access";
import { runFormAction, type FormState } from "@/server/run-form-action";
import {
  changeTeamRole,
  deactivateMember,
  reactivateMember,
} from "@/server/services/team";
import {
  inviteToTeam,
  resendTeamInvite,
  revokeTeamInvite,
} from "@/server/services/team-invites";

const refresh = () => revalidatePath("/admin/team");

/** Every team change is the OWNER's: the "team" section is theirs alone. */
const owner = () => requireAdminSection("team");

export async function sendTeamInvite(_previous: FormState, form: FormData) {
  return runFormAction(
    teamInviteSchema,
    form,
    "admin.team-invite",
    async (input) => {
      const { id } = await owner();
      try {
        await inviteToTeam(id, input);
      } finally {
        refresh();
      }
      return `Invitation sent to ${input.email}`;
    },
  );
}

export async function resendInvite(_previous: FormState, form: FormData) {
  return runFormAction(
    teamInviteIdSchema,
    form,
    "admin.team-invite-resend",
    async (input) => {
      const { id } = await owner();
      try {
        return `Sent again to ${await resendTeamInvite(id, input)}`;
      } finally {
        refresh();
      }
    },
  );
}

export async function revokeInvite(_previous: FormState, form: FormData) {
  return runFormAction(
    teamInviteIdSchema,
    form,
    "admin.team-invite-revoke",
    async (input) => {
      const { id } = await owner();
      const email = await revokeTeamInvite(id, input);
      refresh();
      return `Invitation to ${email} revoked`;
    },
  );
}

export async function saveTeamRole(_previous: FormState, form: FormData) {
  return runFormAction(
    teamRoleSchema,
    form,
    "admin.team-role",
    async (input) => {
      const { id } = await owner();
      await changeTeamRole(id, input);
      refresh();
      return "Role saved";
    },
  );
}

export async function deactivate(_previous: FormState, form: FormData) {
  return runFormAction(
    teamMemberSchema,
    form,
    "admin.team-deactivate",
    async (input) => {
      const { id } = await owner();
      await deactivateMember(id, input);
      refresh();
      return "Deactivated";
    },
  );
}

export async function reactivate(_previous: FormState, form: FormData) {
  return runFormAction(
    teamMemberSchema,
    form,
    "admin.team-reactivate",
    async (input) => {
      const { id } = await owner();
      await reactivateMember(id, input);
      refresh();
      return "Reactivated";
    },
  );
}
