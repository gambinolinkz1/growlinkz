import { z } from "zod";

import { LEAD_STATUSES } from "@/lib/leads";

import { paragraph, recordId } from "./fields";

/** /portal/leads query string. Anything unknown is dropped, not an error. */
export const leadFiltersSchema = z.object({
  status: z.enum(LEAD_STATUSES).optional().catch(undefined),
  q: z.string().trim().max(100).optional().catch(undefined),
});
export type LeadFilters = z.output<typeof leadFiltersSchema>;

export const leadStatusSchema = z.object({
  clientId: recordId,
  leadId: recordId,
  status: z.enum(LEAD_STATUSES, "Pick a status."),
});

export const leadEmailsSchema = z.object({
  clientId: recordId,
  leadEmails: z.enum(["EACH", "DAILY", "OFF"], "Pick an option."),
});

export const changeRequestSchema = z.object({
  clientId: recordId,
  details: paragraph(2000).min(5, "Tell us what you’d like changed."),
});

export const payInvoiceSchema = z.object({
  clientId: recordId,
  invoiceId: recordId,
});
