import "server-only";

import { randomUUID } from "node:crypto";

import * as Sentry from "@sentry/nextjs";

import {
  MAX_UPLOAD_BYTES,
  sniffUploadType,
  UPLOAD_TYPES,
  type UploadType,
} from "@/lib/order-documents";
import { db } from "@/server/db";
import {
  NotFoundError,
  ServiceUnavailableError,
  ValidationError,
} from "@/server/errors";
import { r2Config } from "@/server/integrations/r2/config";
import {
  deleteObject,
  headObject,
  readObjectStart,
} from "@/server/integrations/r2/objects";
import { presignObject } from "@/server/integrations/r2/presign";

const UPLOAD_URL_SECONDS = 10 * 60;
const VIEW_URL_SECONDS = 5 * 60;

/** Files the team puts in a client's portal. */
const KINDS = {
  screenshot: {
    types: ["image/jpeg", "image/png"],
    problem: "Please choose a JPG or PNG under 10 MB.",
  },
  report: {
    types: ["application/pdf"],
    problem: "Please choose a PDF under 10 MB.",
  },
} as const satisfies Record<
  string,
  { types: readonly UploadType[]; problem: string }
>;
export type ClientFileKind = keyof typeof KINDS;

function requireR2() {
  const config = r2Config();
  if (!config) {
    throw new ServiceUnavailableError(
      "File storage isn’t set up yet (the R2 settings are missing).",
    );
  }
  return config;
}

function allowedType(kind: ClientFileKind, type: string | null) {
  return (KINDS[kind].types as readonly string[]).includes(type ?? "");
}

/**
 * A 10-minute upload link, bound to the file's type. The caller has checked
 * the client (requireAdminClient).
 */
export async function startClientUpload(input: {
  clientId: string;
  kind: ClientFileKind;
  contentType: string;
  sizeBytes: number;
}) {
  const { clientId, kind, contentType, sizeBytes } = input;
  if (
    !allowedType(kind, contentType) ||
    sizeBytes < 1 ||
    sizeBytes > MAX_UPLOAD_BYTES
  ) {
    throw new ValidationError(KINDS[kind].problem);
  }
  const extension = UPLOAD_TYPES[contentType as UploadType];
  const fileKey = `clients/${clientId}/${kind}/${randomUUID()}.${extension}`;
  const uploadUrl = await presignObject(requireR2(), fileKey, {
    method: "PUT",
    expiresSeconds: UPLOAD_URL_SECONDS,
    headers: { "Content-Type": contentType },
  });
  return { fileKey, uploadUrl };
}

/**
 * What really arrived: size and first bytes. The key comes back from the
 * browser, so it must be one we'd make for this client and kind.
 */
export async function checkClientUpload(input: {
  clientId: string;
  kind: ClientFileKind;
  fileKey: string;
}) {
  const prefix = `clients/${input.clientId}/${input.kind}/`;
  const name = input.fileKey.slice(prefix.length);
  if (
    !input.fileKey.startsWith(prefix) ||
    !/^[\da-f-]{36}\.(jpg|png|pdf)$/.test(name)
  ) {
    throw new ValidationError("Please choose the file again.");
  }
  const config = requireR2();
  const stored = await headObject(config, input.fileKey);
  if (!stored) {
    throw new ValidationError("We didn’t receive the file. Please try again.");
  }
  const type =
    stored.sizeBytes > 0 && stored.sizeBytes <= MAX_UPLOAD_BYTES
      ? sniffUploadType(await readObjectStart(config, input.fileKey, 8))
      : null;
  if (!allowedType(input.kind, type)) {
    await deleteObject(config, input.fileKey);
    throw new ValidationError(KINDS[input.kind].problem);
  }
}

/** After a replacement is saved. A leftover file is harmless, so never throws. */
export async function deleteReplacedFile(
  oldKey: string | null,
  newKey: string,
) {
  const config = r2Config();
  if (!config || !oldKey || oldKey === newKey) return;
  try {
    await deleteObject(config, oldKey);
  } catch (error) {
    Sentry.captureException(error, { tags: { action: "client-file.delete" } });
  }
}

/** A 5-minute link. Callers have passed requirePortalAccess for this client. */
function viewUrl(fileKey: string, disposition = "inline") {
  return presignObject(requireR2(), fileKey, {
    method: "GET",
    expiresSeconds: VIEW_URL_SECONDS,
    query: { "response-content-disposition": disposition },
  });
}

export async function openScreenshot(clientId: string) {
  const client = await db.client.findUnique({
    where: { id: clientId },
    select: { websiteShotKey: true },
  });
  if (!client?.websiteShotKey) throw new NotFoundError();
  return viewUrl(client.websiteShotKey);
}

export async function openReport(
  clientId: string,
  reportId: string,
  { how, drafts }: { how: "inline" | "attachment"; drafts: boolean },
) {
  const report = await db.report.findFirst({
    where: {
      id: reportId,
      clientId,
      ...(!drafts && { status: "PUBLISHED" as const }),
    },
    select: {
      fileKey: true,
      month: true,
      client: { select: { slug: true } },
    },
  });
  if (!report) throw new NotFoundError();
  return viewUrl(
    report.fileKey,
    `${how}; filename="${report.client.slug}-report-${report.month}.pdf"`,
  );
}
