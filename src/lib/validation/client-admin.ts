import { z } from "zod";

import { parseNaira } from "@/lib/money";
import { normalizeWebsiteUrl } from "@/lib/website-url";

import { emailField, line, paragraph, recordId } from "./fields";

const websiteUrl = z.string().transform((value, ctx) => {
  if (!value.trim()) return null;
  const url = normalizeWebsiteUrl(value);
  if (!url) {
    ctx.addIssue({
      code: "custom",
      message: "Enter a website, e.g. verityhomes.ng.",
    });
    return z.NEVER;
  }
  return url;
});

/** Sent by the OWNER's forms only; a MANAGER's choice is ignored. */
const managerId = z
  .string()
  .max(64)
  .transform((value) => value || null)
  .optional();

const basics = {
  name: line("Enter the client’s business name."),
  plan: line("Enter a plan, e.g. Growth.", 40),
  websiteUrl,
  managerId,
};

export const createClientSchema = z.object(basics);
export type CreateClientInput = z.output<typeof createClientSchema>;

const naira = (minKobo: number, maxKobo: number, message: string) =>
  z.string().transform((value, ctx) => {
    const kobo = parseNaira(value);
    if (kobo === null || kobo < minKobo || kobo > maxKobo) {
      ctx.addIssue({ code: "custom", message });
      return z.NEVER;
    }
    return kobo;
  });

export const updateClientSchema = z.object({
  clientId: recordId,
  ...basics,
  status: z.enum(["ACTIVE", "PAUSED", "OFFBOARDING"], "Pick a status."),
  /** OWNER only, like the manager. */
  feeKobo: naira(
    0,
    20_000_000 * 100,
    "Enter the monthly fee in naira, or 0.",
  ).optional(),
});
export type UpdateClientInput = z.output<typeof updateClientSchema>;

export const inviteSchema = z.object({
  clientId: recordId,
  email: emailField,
  role: z.enum(["CLIENT_OWNER", "CLIENT_MEMBER"], "Pick a role."),
});

export const removeInviteSchema = z.object({
  clientId: recordId,
  inviteId: recordId,
});
export const removeMemberSchema = z.object({
  clientId: recordId,
  membershipId: recordId,
});
export const clientIdSchema = z.object({ clientId: recordId });

export const uploadSchema = z.object({
  clientId: recordId,
  kind: z.enum(["screenshot", "report"]),
  contentType: z.string().max(100),
  sizeBytes: z.number().int(),
});

export const websiteSchema = z.object({
  clientId: recordId,
  websiteStatus: z.enum(["BUILDING", "LIVE", "MAINTENANCE"], "Pick a status."),
  websiteNote: paragraph(500),
  /** Empty = keep the picture we have. */
  fileKey: z.string().max(200).optional(),
});

/** "2026-11" */
export const reportMonth = z
  .string()
  .regex(/^20\d\d-(0[1-9]|1[0-2])$/, "Pick the month of the report.");

export const MAX_REPORT_NUMBERS = 4;

export const reportNumbersSchema = z.array(
  z.object({
    label: paragraph(40),
    value: paragraph(20),
    note: paragraph(60).optional(),
  }),
);

export const reportSchema = z.object({
  clientId: recordId,
  month: reportMonth,
  headline: line("Write one line that sums up the month.", 140),
  summary: paragraph(2000),
  numbers: reportNumbersSchema
    .max(MAX_REPORT_NUMBERS)
    .transform((rows) => rows.filter((row) => row.label || row.value))
    .refine((rows) => rows.every((row) => row.label && row.value), {
      message: "Give every number a name and a value.",
    }),
  fileKey: z.string().min(1, "Choose the PDF.").max(200),
});
export type ReportInput = z.output<typeof reportSchema>;

export const reportStatusSchema = z.object({
  clientId: recordId,
  reportId: recordId,
  status: z.enum(["DRAFT", "PUBLISHED"], "Pick a status."),
});
export type ReportStatusInput = z.output<typeof reportStatusSchema>;

export const previewReportSchema = z.object({
  clientId: recordId,
  month: reportMonth,
});

export const invoiceSchema = z.object({
  clientId: recordId,
  item: line("Say what the invoice is for, e.g. Growth plan · January."),
  amountKobo: naira(
    100 * 100,
    20_000_000 * 100,
    "Enter an amount from ₦100 to ₦20,000,000.",
  ),
  billedEmail: emailField,
  /** The end of that day in Lagos. */
  dueAt: z
    .string()
    .regex(/^20\d\d-\d\d-\d\d$/, "Pick the due date.")
    .transform((day) => new Date(`${day}T23:59:59+01:00`))
    .refine((date) => !Number.isNaN(date.getTime()), "Pick the due date."),
});
export type InvoiceInput = z.output<typeof invoiceSchema>;

export const invoiceIdSchema = z.object({
  clientId: recordId,
  invoiceId: recordId,
});

export const requestStatusSchema = z.object({
  requestId: recordId,
  status: z.enum(["NEW", "IN_PROGRESS", "DONE"], "Pick a status."),
});
