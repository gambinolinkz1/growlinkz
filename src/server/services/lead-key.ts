import "server-only";

import { createHash, randomBytes } from "node:crypto";

import { db } from "@/server/db";

const KEY = /^glk_[A-Za-z0-9_-]{32}$/;

/** The key is 192 random bits, so a plain hash is enough. */
export function hashLeadKey(key: string) {
  return createHash("sha256").update(key).digest("hex");
}

/**
 * Makes the client's lead key and returns it: the only time anyone sees it.
 * A new key stops the old one at once.
 */
export async function replaceLeadKey(actorUserId: string, clientId: string) {
  const key = `glk_${randomBytes(24).toString("base64url")}`;
  const leadKeyHint = key.slice(-4);
  await db.$transaction([
    db.client.update({
      where: { id: clientId },
      data: { leadKeyHash: hashLeadKey(key), leadKeyHint },
    }),
    db.auditLog.create({
      data: {
        actorUserId,
        clientId,
        action: "lead-key.replaced",
        detail: { leadKeyHint },
      },
    }),
  ]);
  return key;
}

export async function findClientByLeadKey(key: string) {
  if (!KEY.test(key)) return null;
  return db.client.findUnique({
    where: { leadKeyHash: hashLeadKey(key) },
    select: { id: true, websiteUrl: true },
  });
}
