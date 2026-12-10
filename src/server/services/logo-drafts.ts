import "server-only";

import { z } from "zod";

import { matchIndustry } from "@/lib/logo/brief";
import {
  brandName,
  logoConfigSchema,
  type LogoConfig,
} from "@/lib/logo/config";
import { db } from "@/server/db";
import { hashClientIp } from "@/server/services/ip-hash";
import { consumeRateLimit } from "@/server/services/rate-limit-logic";

const isId = (id: string) => z.uuid().safeParse(id).success;

/** A draft by its random id, or null. Never a logo that is being made. */
export async function getLogoDraft(id: string) {
  if (!isId(id)) return null;
  const draft = await db.logoDesign.findUnique({
    where: { id },
    select: { id: true, config: true, status: true },
  });
  if (draft?.status !== "DRAFT") return null;
  const config = logoConfigSchema.safeParse(draft.config);
  return config.success ? { id: draft.id, config: config.data } : null;
}

/** What the builder starts with: an earlier draft and/or a name check. */
export async function getLogoStart(ids: {
  checkId: string | null;
  draftId: string | null;
}) {
  const [draft, check] = await Promise.all([
    ids.draftId ? getLogoDraft(ids.draftId) : null,
    ids.checkId && isId(ids.checkId)
      ? db.nameCheck.findUnique({
          where: { id: ids.checkId },
          select: { id: true, firstName: true, description: true },
        })
      : null,
  ]);
  return {
    draft,
    checkId: check?.id ?? null,
    name: check ? brandName(check.firstName) : "",
    description: check?.description.slice(0, 300) ?? "",
    industry: check ? matchIndustry(check.description) : null,
  };
}

/**
 * Saves the customer's draft and returns its id. An id that isn't an open
 * draft of their own (no order yet) gets a new draft instead.
 */
export async function saveLogoDraft(
  input: { id: string | null; config: LogoConfig },
  context: { ip: string },
) {
  await consumeRateLimit(
    db,
    "start.logo-save",
    hashClientIp(context.ip),
    new Date(),
  );
  if (input.id) {
    const { count } = await db.logoDesign.updateMany({
      where: { id: input.id, orderId: null, status: "DRAFT" },
      data: { config: input.config },
    });
    if (count === 1) return input.id;
  }
  const draft = await db.logoDesign.create({
    data: { config: input.config },
    select: { id: true },
  });
  return draft.id;
}
