import { z } from "zod";

import { emailField, recordId } from "./fields";

const role = z.enum(
  ["OWNER", "MANAGER", "CREATOR", "LAWYER", "DESIGNER"],
  "Pick a role.",
);

export const teamInviteSchema = z.object({ email: emailField, role });
export const teamInviteIdSchema = z.object({ inviteId: recordId });
export const teamRoleSchema = z.object({ userId: recordId, role });
export const teamMemberSchema = z.object({ userId: recordId });
