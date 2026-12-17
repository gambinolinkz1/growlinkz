import type { AgencyRole } from "@/generated/prisma/client";
import { TEAM_ROLES } from "@/lib/team-roles";
import { cn } from "@/lib/utils";

export function RolePill({
  role,
  muted = false,
}: {
  role: AgencyRole;
  muted?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-block rounded-full px-2.5 py-1 text-xs font-bold whitespace-nowrap",
        muted
          ? "bg-chip text-muted-foreground"
          : role === "OWNER"
            ? "bg-lime text-ink"
            : "bg-green-soft text-green-dark",
      )}
    >
      {TEAM_ROLES[role].label}
    </span>
  );
}
