import "server-only";

import {
  reportNumbersSchema,
  type ReportInput,
  type ReportStatusInput,
} from "@/lib/validation/client-admin";
import { db } from "@/server/db";
import { NotFoundError } from "@/server/errors";
import {
  checkClientUpload,
  deleteReplacedFile,
} from "@/server/services/client-files";

const listed = {
  id: true,
  month: true,
  headline: true,
  status: true,
  summary: true,
  numbers: true,
} as const;

/**
 * Newest month first. Callers have checked access to the client. Drafts are
 * for the team only, so they have to be asked for.
 */
export async function listReports(
  clientId: string,
  { drafts = false }: { drafts?: boolean } = {},
) {
  const reports = await db.report.findMany({
    where: { clientId, ...(!drafts && { status: "PUBLISHED" as const }) },
    select: listed,
    orderBy: { month: "desc" },
  });
  return reports.map((report) => ({
    ...report,
    numbers: reportNumbersSchema.parse(report.numbers),
  }));
}
export type ClientReport = Awaited<ReturnType<typeof listReports>>[number];

/**
 * Adds a month's report, or replaces it. Either way it is a draft until
 * someone publishes it, so nothing unchecked reaches the client.
 */
export async function saveReport(actorUserId: string, input: ReportInput) {
  const { clientId, month, summary, ...rest } = input;
  await checkClientUpload({ clientId, kind: "report", fileKey: input.fileKey });
  const where = { clientId_month: { clientId, month } };
  const data = {
    ...rest,
    summary: summary || null,
    status: "DRAFT" as const,
    uploadedByUserId: actorUserId,
  };
  const before = await db.report.findUnique({
    where,
    select: { fileKey: true },
  });
  await db.$transaction([
    db.report.upsert({
      where,
      create: { clientId, month, ...data },
      update: data,
    }),
    db.auditLog.create({
      data: {
        actorUserId,
        clientId,
        action: before ? "report.replaced" : "report.added",
        detail: { month },
      },
    }),
  ]);
  await deleteReplacedFile(before?.fileKey ?? null, input.fileKey);
}

/** Publishes a report, or takes it back to draft. */
export async function setReportStatus(
  actorUserId: string,
  { clientId, reportId, status }: ReportStatusInput,
) {
  await db.$transaction(async (tx) => {
    const { count } = await tx.report.updateMany({
      where: { id: reportId, clientId },
      data: { status },
    });
    if (count === 0) throw new NotFoundError();
    await tx.auditLog.create({
      data: {
        actorUserId,
        clientId,
        action:
          status === "PUBLISHED" ? "report.published" : "report.unpublished",
        detail: { reportId },
      },
    });
  });
}
