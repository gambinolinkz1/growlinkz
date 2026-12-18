import "server-only";

import { lagosMonthStart } from "@/lib/lagos-time";
import type {
  CreateClientInput,
  UpdateClientInput,
} from "@/lib/validation/client-admin";
import type { WebsiteStatus } from "@/generated/prisma/client";
import { clientScope, type ClientViewer } from "@/server/access-policy";
import { db } from "@/server/db";
import { NotFoundError, ValidationError } from "@/server/errors";
import {
  checkClientUpload,
  deleteReplacedFile,
} from "@/server/services/client-files";

/** The team members who can look after a client. */
const CAN_MANAGE = {
  agencyRole: { in: ["OWNER" as const, "MANAGER" as const] },
};

const manager = {
  where: { user: CAN_MANAGE },
  select: { user: { select: { id: true, name: true } } },
  orderBy: { createdAt: "asc" as const },
  take: 1,
};

/** The OWNER sees every client, a MANAGER their own. */
export async function listClients(viewer: ClientViewer, now: Date) {
  const clients = await db.client.findMany({
    where: clientScope(viewer),
    select: {
      id: true,
      name: true,
      plan: true,
      status: true,
      websiteUrl: true,
      analyticsProblem: true,
      assignments: manager,
      _count: {
        select: {
          memberships: true,
          leads: { where: { createdAt: { gte: lagosMonthStart(now) } } },
          changeRequests: { where: { status: { not: "DONE" } } },
        },
      },
    },
    orderBy: { name: "asc" },
  });
  return clients.map(({ assignments, _count, ...client }) => ({
    ...client,
    manager: assignments[0]?.user ?? null,
    people: _count.memberships,
    leadsThisMonth: _count.leads,
    openRequests: _count.changeRequests,
  }));
}
export type ClientListItem = Awaited<ReturnType<typeof listClients>>[number];

/** Everything on /admin/clients/[clientId]. The caller has checked access. */
export async function getClientDetail(clientId: string) {
  const client = await db.client.findUnique({
    where: { id: clientId },
    select: {
      id: true,
      name: true,
      plan: true,
      status: true,
      feeKobo: true,
      websiteUrl: true,
      websiteStatus: true,
      websiteNote: true,
      websiteNoteAt: true,
      websiteShotAt: true,
      leadKeyHint: true,
      createdAt: true,
      assignments: manager,
      memberships: {
        select: {
          id: true,
          role: true,
          user: { select: { name: true, email: true } },
        },
        orderBy: { createdAt: "asc" },
      },
      invites: {
        where: { acceptedAt: null },
        select: {
          id: true,
          email: true,
          role: true,
          clerkInvitationId: true,
          createdAt: true,
        },
        orderBy: { createdAt: "asc" },
      },
      _count: { select: { leads: true } },
    },
  });
  if (!client) throw new NotFoundError();
  const { assignments, _count, ...rest } = client;
  return {
    ...rest,
    manager: assignments[0]?.user ?? null,
    totalLeads: _count.leads,
  };
}
export type ClientDetail = Awaited<ReturnType<typeof getClientDetail>>;

/** For the OWNER's "Account manager" menu. */
export function listManagers() {
  return db.user.findMany({
    where: CAN_MANAGE,
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });
}

async function requireManager(id: string) {
  const found = await db.user.findFirst({
    where: { id, ...CAN_MANAGE },
    select: { id: true },
  });
  if (!found) throw new ValidationError("Pick a manager from the list.");
}

function slugify(name: string) {
  return (
    name
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z\d]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 50) || "client"
  );
}

async function freeSlug(name: string) {
  const base = slugify(name);
  const taken = await db.client.findMany({
    where: { slug: { startsWith: base } },
    select: { slug: true },
  });
  const slugs = new Set(taken.map(({ slug }) => slug));
  let slug = base;
  for (let i = 2; slugs.has(slug); i++) slug = `${base}-${i}`;
  return slug;
}

/**
 * The OWNER picks the manager. A MANAGER always gets their own new client,
 * or they couldn't open it.
 */
export async function createClient(
  viewer: ClientViewer,
  input: CreateClientInput,
) {
  const { managerId, ...data } = input;
  const assigned = viewer.agencyRole === "OWNER" ? managerId : viewer.id;
  if (assigned) await requireManager(assigned);
  const slug = await freeSlug(data.name);
  return db.$transaction(async (tx) => {
    const client = await tx.client.create({
      data: {
        ...data,
        slug,
        ...(assigned && { assignments: { create: { userId: assigned } } }),
      },
      select: { id: true },
    });
    await tx.auditLog.create({
      data: {
        actorUserId: viewer.id,
        clientId: client.id,
        action: "client.created",
        detail: { name: data.name, managerId: assigned ?? null },
      },
    });
    return client.id;
  });
}

/** The fee and the manager change only when the OWNER saves. */
export async function updateClient(
  viewer: ClientViewer,
  input: UpdateClientInput,
) {
  const { clientId, managerId, feeKobo, ...data } = input;
  const isOwner = viewer.agencyRole === "OWNER";
  if (isOwner && managerId) await requireManager(managerId);
  await db.$transaction(async (tx) => {
    await tx.client.update({
      where: { id: clientId },
      data: { ...data, ...(isOwner && { feeKobo }) },
    });
    if (isOwner && managerId !== undefined) {
      // Creators stay assigned: they aren't the account manager.
      await tx.clientAssignment.deleteMany({
        where: {
          clientId,
          user: CAN_MANAGE,
          ...(managerId && { userId: { not: managerId } }),
        },
      });
      if (managerId) {
        const ids = { userId: managerId, clientId };
        await tx.clientAssignment.upsert({
          where: { userId_clientId: ids },
          create: ids,
          update: {},
        });
      }
    }
    await tx.auditLog.create({
      data: {
        actorUserId: viewer.id,
        clientId,
        action: "client.updated",
        detail: {
          ...data,
          ...(isOwner && {
            feeKobo: feeKobo ?? null,
            managerId: managerId ?? null,
          }),
        },
      },
    });
  });
}

/** What the client sees on their Website page. */
export async function updateWebsite(input: {
  clientId: string;
  websiteStatus: WebsiteStatus;
  websiteNote: string;
  fileKey?: string;
}) {
  const { clientId, websiteStatus, fileKey } = input;
  if (fileKey)
    await checkClientUpload({ clientId, kind: "screenshot", fileKey });
  const before = await db.client.findUnique({
    where: { id: clientId },
    select: { websiteNote: true, websiteShotKey: true },
  });
  if (!before) throw new NotFoundError();
  const websiteNote = input.websiteNote || null;
  const now = new Date();
  await db.client.update({
    where: { id: clientId },
    data: {
      websiteStatus,
      ...(websiteNote !== before.websiteNote && {
        websiteNote,
        websiteNoteAt: websiteNote ? now : null,
      }),
      ...(fileKey && { websiteShotKey: fileKey, websiteShotAt: now }),
    },
  });
  if (fileKey) await deleteReplacedFile(before.websiteShotKey, fileKey);
}
