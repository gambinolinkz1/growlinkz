import type { AgencyRole } from "@/generated/prisma/client";

/** Every team role, most access first, with what it opens (access-policy). */
export const TEAM_ROLES: Record<AgencyRole, { label: string; access: string }> =
  {
    OWNER: { label: "Owner", access: "Everything, including billing" },
    MANAGER: {
      label: "Manager",
      access: "Clients, inbox, ads, leads, reports",
    },
    CREATOR: { label: "Creator", access: "Content studio and calendar" },
    LAWYER: {
      label: "Lawyer",
      access: "Registration and SCUML orders assigned to them",
    },
    DESIGNER: { label: "Designer", access: "Logo and business card orders" },
  };

export const TEAM_ROLE_KEYS = Object.keys(TEAM_ROLES) as AgencyRole[];
