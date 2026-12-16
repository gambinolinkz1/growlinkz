import "server-only";

import {
  reportNumbersSchema,
  type ReportInput,
} from "@/lib/validation/client-admin";
import { db } from "@/server/db";
import {
  checkClientUpload,
  deleteReplacedFile,
} from "@/server/services/client-files";

const listed = {
  id: true,
  month: true,
  headline: true,
  summary: true,
  numbers: true,
} as const;

/** Newest month first. Callers have checked access to the client. */
export async function listReports(clientId: string) {
  const reports = await db.report.findMany({
    where: { clientId },
    select: listed,
    orderBy: { month: "desc" },
  });
  return reports.map((report) => ({
    ...report,
    numbers: reportNumbersSchema.parse(report.numbers),
  }));
}
export type ClientReport = Awaited<ReturnType<typeof listReports>>[number];

/** Adds a month's report, or replaces it. The client sees it straight away. */
export async function saveReport(actorUserId: string, input: ReportInput) {
  const { clientId, month, summary, ...rest } = input;
  await checkClientUpload({ clientId, kind: "report", fileKey: input.fileKey });
  const where = { clientId_month: { clientId, month } };
  const data = {
    ...rest,
    summary: summary || null,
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
