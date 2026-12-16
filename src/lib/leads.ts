import type { LeadEmails, LeadStatus } from "@/generated/prisma/client";
import { formatLagos } from "@/lib/lagos-time";

export const LEAD_STATUS_LABELS: Record<LeadStatus, string> = {
  NEW: "New",
  CONTACTED: "Contacted",
  WON: "Won",
  LOST: "Lost",
};
export const LEAD_STATUSES = Object.keys(LEAD_STATUS_LABELS) as LeadStatus[];

export const LEAD_EMAIL_LABELS: Record<LeadEmails, string> = {
  EACH: "Every new lead",
  DAILY: "One summary a day",
  OFF: "No emails",
};

const CHANNELS: Record<string, string> = {
  facebook: "Facebook",
  fb: "Facebook",
  meta: "Facebook",
  instagram: "Instagram",
  ig: "Instagram",
  google: "Google",
  tiktok: "TikTok",
  whatsapp: "WhatsApp",
};

/** Where a lead came from, as the client reads it. */
export function leadChannel(utmSource: string | undefined) {
  if (!utmSource) return "Website form";
  return CHANNELS[utmSource.toLowerCase()] ?? utmSource;
}

type ExportedLead = {
  createdAt: Date;
  name: string;
  phone: string | null;
  email: string | null;
  interest: string | null;
  message: string | null;
  channel: string;
  sourceLabel: string | null;
  status: LeadStatus;
};

/**
 * One CSV cell. Strangers type these values, so anything a spreadsheet would
 * run as a formula gets a leading apostrophe. Phone numbers are left alone.
 */
function csvCell(value: string) {
  const isPhone = /^\+\d{6,15}$/.test(value);
  const safe = !isPhone && /^\s*[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replaceAll('"', '""')}"`;
}

/** Starts with a byte order mark so Excel reads names with accents. */
export function leadsToCsv(leads: ExportedLead[]) {
  const rows = leads.map((lead) => [
    `${formatLagos(lead.createdAt, "date")} ${formatLagos(lead.createdAt).slice(-5)}`,
    lead.name,
    lead.phone ?? "",
    lead.email ?? "",
    lead.interest ?? "",
    lead.message ?? "",
    lead.channel,
    lead.sourceLabel ?? "",
    LEAD_STATUS_LABELS[lead.status],
  ]);
  const header = [
    "Date (Lagos)",
    "Name",
    "Phone",
    "Email",
    "Interested in",
    "Message",
    "Channel",
    "Came from",
    "Status",
  ];
  return `﻿${[header, ...rows]
    .map((row) => row.map(csvCell).join(","))
    .join("\r\n")}\r\n`;
}
