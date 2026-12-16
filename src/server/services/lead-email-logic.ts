import type { Lead } from "@/generated/prisma/client";

import { render, type Content, type Row } from "./order-email-logic";

type EmailLead = Pick<
  Lead,
  | "name"
  | "phone"
  | "email"
  | "interest"
  | "message"
  | "channel"
  | "sourceLabel"
>;

const SETTINGS = "Change how often we email you on the Leads page.";

export function buildLeadEmail(
  clientName: string,
  lead: EmailLead,
  leadsUrl: string,
): Content {
  const optional = (label: string, value: string | null): Row[] =>
    value ? [[label, value]] : [];
  return render(
    `New lead: ${lead.name}`,
    `${clientName} has a new enquiry. People buy from whoever replies first.`,
    [
      ["Name", lead.name],
      ...optional("Phone", lead.phone),
      ...optional("Email", lead.email),
      ...optional("Interested in", lead.interest),
      ...optional("Message", lead.message),
      [
        "Came from",
        [lead.channel, lead.sourceLabel].filter(Boolean).join(" · "),
      ],
    ],
    [`See all your leads: ${leadsUrl}`, SETTINGS],
  );
}

const MAX_LISTED = 50;

export function buildLeadDigest(
  clientName: string,
  leads: EmailLead[],
  leadsUrl: string,
): Content {
  const count = `${leads.length} new ${leads.length === 1 ? "lead" : "leads"}`;
  return render(
    `${count} yesterday`,
    `${clientName} had ${count} yesterday.`,
    leads
      .slice(0, MAX_LISTED)
      .map((lead) => [
        lead.name,
        [lead.phone ?? lead.email, lead.interest, lead.channel]
          .filter(Boolean)
          .join(" · "),
      ]),
    [
      ...(leads.length > MAX_LISTED
        ? [`And ${leads.length - MAX_LISTED} more.`]
        : []),
      `See all your leads: ${leadsUrl}`,
      SETTINGS,
    ],
  );
}
