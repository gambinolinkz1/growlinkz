import "server-only";

import { randomUUID } from "node:crypto";

import type { OrderDocumentKind } from "@/generated/prisma/client";
import {
  MAX_UPLOAD_BYTES,
  requiredDocuments,
  sniffUploadType,
  UPLOAD_TYPES,
  type UploadType,
} from "@/lib/order-documents";
import { formatOrderNumber } from "@/lib/service-catalog";
import { isTrackingToken } from "@/lib/tracker-link";
import { db } from "@/server/db";
import {
  ForbiddenError,
  NotFoundError,
  ServiceUnavailableError,
  ValidationError,
} from "@/server/errors";
import { r2Config, type R2Config } from "@/server/integrations/r2/config";
import {
  deleteObject,
  headObject,
  readObjectStart,
} from "@/server/integrations/r2/objects";
import { presignObject } from "@/server/integrations/r2/presign";
import { hashClientIp } from "@/server/services/ip-hash";
import {
  canViewDocuments,
  type OrderViewer,
} from "@/server/services/order-access-logic";
import { orderItemsSchema } from "@/server/services/order-email-logic";
import { consumeRateLimit } from "@/server/services/rate-limit-logic";

const UPLOAD_URL_SECONDS = 10 * 60;
const VIEW_URL_SECONDS = 5 * 60;
export const DOCUMENT_VIEWED = "order-document.viewed";
export const DOCUMENT_VIEW_DENIED = "order-document.view-denied";

const BAD_FILE = "Please upload a JPG, PNG or PDF under 10 MB.";

function requireR2(): R2Config {
  const config = r2Config();
  if (!config) throw new ServiceUnavailableError("Uploads are switched off");
  return config;
}

async function orderForUpload(token: string) {
  const order = isTrackingToken(token)
    ? await db.order.findUnique({
        where: { trackingToken: token },
        select: { id: true, status: true, businessType: true, items: true },
      })
    : null;
  if (!order) throw new NotFoundError();
  return order;
}

/**
 * Step 1 of a customer upload: checks the order wants this document now,
 * saves a PENDING row and returns a 10-minute presigned PUT bound to the
 * file's type. The browser sends the file straight to R2.
 */
export async function requestDocumentUpload(
  input: {
    token: string;
    kind: OrderDocumentKind;
    contentType: UploadType;
    sizeBytes: number;
  },
  context: { ip: string },
) {
  const config = requireR2();
  await consumeRateLimit(
    db,
    "start.document-upload",
    hashClientIp(context.ip),
    new Date(),
  );
  const order = await orderForUpload(input.token);
  if (order.status !== "DOCUMENTS_NEEDED") {
    throw new ValidationError(
      "We’re not collecting documents for this order now.",
    );
  }
  const wanted = requiredDocuments(
    order.businessType,
    orderItemsSchema.parse(order.items).map((item) => item.key),
  );
  if (!wanted.includes(input.kind)) {
    throw new ValidationError("This order doesn’t need that document.");
  }
  if (input.sizeBytes < 1 || input.sizeBytes > MAX_UPLOAD_BYTES) {
    throw new ValidationError(BAD_FILE);
  }

  const id = randomUUID();
  const fileKey = `orders/${order.id}/${id}.${UPLOAD_TYPES[input.contentType]}`;
  await db.orderDocument.create({
    data: {
      id,
      orderId: order.id,
      kind: input.kind,
      fileKey,
      contentType: input.contentType,
      sizeBytes: input.sizeBytes,
      uploadedBy: "customer",
    },
  });
  const uploadUrl = await presignObject(config, fileKey, {
    method: "PUT",
    expiresSeconds: UPLOAD_URL_SECONDS,
    headers: { "Content-Type": input.contentType },
  });
  return { documentId: id, uploadUrl };
}

/**
 * Step 2: once the browser says it's done, checks what really arrived (size
 * and first bytes). A file that fails is deleted from R2 and forgotten.
 */
export async function confirmDocumentUpload(input: {
  token: string;
  documentId: string;
}) {
  const config = requireR2();
  const order = await orderForUpload(input.token);
  const doc = await db.orderDocument.findFirst({
    where: { id: input.documentId, orderId: order.id, status: "PENDING" },
    select: { id: true, kind: true, fileKey: true, contentType: true },
  });
  if (!doc) throw new NotFoundError();

  const stored = await headObject(config, doc.fileKey);
  if (!stored) {
    throw new ValidationError("We didn’t receive the file. Please try again.");
  }
  const realType =
    stored.sizeBytes > 0 && stored.sizeBytes <= MAX_UPLOAD_BYTES
      ? sniffUploadType(await readObjectStart(config, doc.fileKey, 8))
      : null;
  if (realType !== doc.contentType) {
    await deleteObject(config, doc.fileKey);
    await db.orderDocument.delete({ where: { id: doc.id } });
    throw new ValidationError(BAD_FILE);
  }
  await db.orderDocument.update({
    where: { id: doc.id },
    data: {
      status: "UPLOADED",
      sizeBytes: stored.sizeBytes,
      uploadedAt: new Date(),
    },
  });
  return { kind: doc.kind };
}

/**
 * A 5-minute link to one customer document, for the OWNER or the order's
 * assigned lawyer only. Every view, and every refused attempt, is written to
 * AuditLog before any link exists.
 */
export async function openOrderDocument(
  viewer: OrderViewer,
  ids: { orderId: string; documentId: string },
) {
  const doc = await db.orderDocument.findFirst({
    where: { id: ids.documentId, orderId: ids.orderId, status: "UPLOADED" },
    select: {
      id: true,
      kind: true,
      fileKey: true,
      contentType: true,
      order: { select: { id: true, number: true, assignedLawyerId: true } },
    },
  });
  if (!doc) throw new NotFoundError();
  const detail = { orderId: doc.order.id, documentId: doc.id, kind: doc.kind };

  if (!canViewDocuments(viewer, doc.order)) {
    await db.auditLog.create({
      data: { actorUserId: viewer.id, action: DOCUMENT_VIEW_DENIED, detail },
    });
    throw new ForbiddenError();
  }
  const config = requireR2();
  await db.auditLog.create({
    data: { actorUserId: viewer.id, action: DOCUMENT_VIEWED, detail },
  });
  const extension = UPLOAD_TYPES[doc.contentType as UploadType] ?? "bin";
  const fileName = `${formatOrderNumber(doc.order.number)}-${doc.kind.toLowerCase()}.${extension}`;
  return presignObject(config, doc.fileKey, {
    method: "GET",
    expiresSeconds: VIEW_URL_SECONDS,
    query: {
      "response-content-disposition": `inline; filename="${fileName}"`,
      "response-content-type": doc.contentType,
    },
  });
}
