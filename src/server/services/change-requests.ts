import "server-only";

import type { ChangeRequestStatus } from "@/generated/prisma/client";
import { clientScope, type ClientViewer } from "@/server/access-policy";
import { db } from "@/server/db";
import { NotFoundError } from "@/server/errors";
import { consumeRateLimit } from "@/server/services/rate-limit-logic";

const OPEN = { status: { not: "DONE" as const } };

/** Lands in /admin/inbox. The caller has checked access to the client. */
export async function createChangeRequest(
  userId: string,
  input: { clientId: string; details: string },
) {
  const now = new Date();
  await consumeRateLimit(db, "portal.change-request", `user:${userId}`, now);
  await db.changeRequest.create({
    data: { ...input, requestedByUserId: userId },
  });
}

export function listChangeRequests(clientId: string) {
  return db.changeRequest.findMany({
    where: { clientId },
    select: {
      id: true,
      details: true,
      status: true,
      createdAt: true,
      doneAt: true,
    },
    orderBy: { createdAt: "desc" },
    take: 20,
  });
}

/** A manager sees requests from their own clients only. */
export function listInbox(viewer: ClientViewer, show: "open" | "done") {
  return db.changeRequest.findMany({
    where: {
      client: clientScope(viewer),
      ...(show === "open" ? OPEN : { status: "DONE" }),
    },
    select: {
      id: true,
      details: true,
      status: true,
      createdAt: true,
      doneAt: true,
      client: { select: { id: true, name: true } },
      requestedBy: { select: { name: true } },
    },
    // The longest wait first; finished ones newest first.
    orderBy: show === "open" ? { createdAt: "asc" } : { doneAt: "desc" },
    take: 100,
  });
}
export type InboxItem = Awaited<ReturnType<typeof listInbox>>[number];

export function countOpenRequests(viewer: ClientViewer) {
  return db.changeRequest.count({
    where: { client: clientScope(viewer), ...OPEN },
  });
}

export async function setRequestStatus(
  viewer: ClientViewer,
  input: { requestId: string; status: ChangeRequestStatus },
) {
  const { count } = await db.changeRequest.updateMany({
    where: { id: input.requestId, client: clientScope(viewer) },
    data: {
      status: input.status,
      doneAt: input.status === "DONE" ? new Date() : null,
    },
  });
  if (count === 0) throw new NotFoundError();
}
