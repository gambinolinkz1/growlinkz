import type {
  ChangeRequestStatus,
  ClientStatus,
  LeadStatus,
  ReportStatus,
  WebsiteStatus,
} from "@/generated/prisma/client";
import type { InvoiceState } from "@/lib/invoices";
import { LEAD_STATUS_LABELS } from "@/lib/leads";

const TONES = {
  green: "bg-green-soft text-green-dark",
  amber: "bg-amber-soft text-amber-text",
  blue: "bg-blue-soft text-blue-text",
  red: "bg-red-soft text-red-text",
  dark: "bg-ink text-lime",
  grey: "bg-toggle text-ink-2",
};
type Tone = keyof typeof TONES;

export function Pill({ tone, children }: { tone: Tone; children: string }) {
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${TONES[tone]}`}
    >
      {children}
    </span>
  );
}

const LEAD: Record<LeadStatus, Tone> = {
  NEW: "green",
  CONTACTED: "amber",
  WON: "dark",
  LOST: "grey",
};
export function LeadPill({ status }: { status: LeadStatus }) {
  return <Pill tone={LEAD[status]}>{LEAD_STATUS_LABELS[status]}</Pill>;
}

const INVOICE: Record<InvoiceState, [Tone, string]> = {
  DUE: ["amber", "Due"],
  OVERDUE: ["red", "Overdue"],
  PAID: ["green", "Paid"],
  CANCELLED: ["grey", "Cancelled"],
};
export function InvoicePill({ state }: { state: InvoiceState }) {
  const [tone, label] = INVOICE[state];
  return <Pill tone={tone}>{label}</Pill>;
}

export function ReportPill({ status }: { status: ReportStatus }) {
  return status === "PUBLISHED" ? (
    <Pill tone="green">Published</Pill>
  ) : (
    <Pill tone="amber">Draft</Pill>
  );
}

export const REQUEST_LABELS: Record<ChangeRequestStatus, string> = {
  NEW: "Sent",
  IN_PROGRESS: "In progress",
  DONE: "Done",
};
const REQUEST: Record<ChangeRequestStatus, Tone> = {
  NEW: "blue",
  IN_PROGRESS: "amber",
  DONE: "green",
};
export function RequestPill({ status }: { status: ChangeRequestStatus }) {
  return <Pill tone={REQUEST[status]}>{REQUEST_LABELS[status]}</Pill>;
}

export const CLIENT_STATUS_LABELS: Record<ClientStatus, string> = {
  ACTIVE: "Active",
  PAUSED: "Paused",
  OFFBOARDING: "Leaving",
};
const CLIENT: Record<ClientStatus, Tone> = {
  ACTIVE: "green",
  PAUSED: "grey",
  OFFBOARDING: "amber",
};
export function ClientPill({ status }: { status: ClientStatus }) {
  return <Pill tone={CLIENT[status]}>{CLIENT_STATUS_LABELS[status]}</Pill>;
}

export const WEBSITE_LABELS: Record<
  WebsiteStatus,
  { label: string; hint: string }
> = {
  BUILDING: { label: "Being built", hint: "We’re working on it" },
  LIVE: { label: "Live", hint: "Open to your customers" },
  MAINTENANCE: { label: "Maintenance", hint: "We’re making changes" },
};
