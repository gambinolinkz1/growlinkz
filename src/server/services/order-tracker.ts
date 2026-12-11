import "server-only";

import type { LogoDesignStatus } from "@/generated/prisma/client";
import { inngest } from "@/inngest/client";
import { requiredDocuments } from "@/lib/order-documents";
import {
  buildBrandingTimeline,
  buildTimeline,
  isPaidOrder,
} from "@/lib/order-status";
import {
  isBrandingOnly,
  priceBranding,
  servicesForCard,
} from "@/lib/service-catalog";
import { isTrackingToken } from "@/lib/tracker-link";
import { db } from "@/server/db";
import { paystackMode } from "@/server/integrations/paystack/config";
import { r2Config } from "@/server/integrations/r2/config";
import { hashClientIp } from "@/server/services/ip-hash";
import { logoConfigSchema } from "@/lib/logo/config";
import { hasPaidCard } from "@/server/services/card-access-logic";
import { cardOffers } from "@/server/services/card-drafts";
import { makeQr } from "@/server/services/card-qr";
import { findTrackedCard } from "@/server/services/card-store";
import { hasPaidLogo } from "@/server/services/logo-access-logic";
import { logoOffer } from "@/server/services/logo-orders";
import { orderItemsSchema } from "@/server/services/order-email-logic";
import { consumeRateLimit } from "@/server/services/rate-limit-logic";
import { normalizeEmail } from "@/server/services/user-sync";

export const TRACKER_LINK_EVENT = "order/tracker-link-requested";

/**
 * The customer's view of an order, found by its tracking token. No contact
 * details, no internal notes and no document links: only what the customer
 * already knows, the public updates and which documents arrived.
 */
export async function getTrackedOrder(token: string) {
  if (!isTrackingToken(token)) return null;
  const order = await db.order.findUnique({
    where: { trackingToken: token },
    select: {
      trackingToken: true,
      number: true,
      status: true,
      firstName: true,
      backupName: true,
      firstNameDecision: true,
      backupNameDecision: true,
      businessType: true,
      items: true,
      assignedLawyer: { select: { name: true } },
      payments: {
        where: { status: "PAID" },
        select: { paidAt: true },
        orderBy: { paidAt: "asc" },
        take: 1,
      },
      updates: {
        where: { public: true },
        select: { id: true, status: true, message: true, createdAt: true },
        orderBy: { createdAt: "desc" },
      },
      documents: {
        where: { status: "UPLOADED" },
        select: { kind: true },
      },
      logoDesign: { select: { config: true, status: true } },
    },
  });
  if (!order) return null;

  const items = orderItemsSchema.parse(order.items);
  const paidAt = order.payments[0]?.paidAt ?? null;
  const history = order.updates.flatMap((update) =>
    update.status ? [{ status: update.status, at: update.createdAt }] : [],
  );
  const [logo, cards] = await Promise.all([
    trackedLogo({ ...order, items }),
    trackedCards({ ...order, items }),
  ]);
  const brandingOnly = isBrandingOnly(items);
  return {
    token: order.trackingToken,
    number: order.number,
    status: order.status,
    firstName: order.firstName,
    backupName: order.backupName,
    firstNameDecision: order.firstNameDecision,
    backupNameDecision: order.backupNameDecision,
    services: items.map((item) => item.label),
    lawyerName: order.assignedLawyer?.name ?? null,
    paidAt,
    /** Just a logo or cards: no CAC steps or documents. */
    brandingOnly,
    timeline: brandingOnly
      ? buildBrandingTimeline(
          { status: order.status, paidAt },
          filesState([logo, cards]),
        )
      : buildTimeline({ ...order, paidAt }, history),
    updates: order.updates,
    documents: requiredDocuments(
      order.businessType,
      items.map((item) => item.key),
    ).map((kind) => ({
      kind,
      uploaded: order.documents.some((doc) => doc.kind === kind),
    })),
    uploadsEnabled: r2Config() !== null,
    logo,
    cards,
  };
}

/** How far the paid designs are, looking at the one that is furthest back. */
function filesState(parts: ({ state: string } | null)[]) {
  const states = parts.map((part) => part?.state);
  if (states.includes("choose")) return "choose";
  return states.includes("making") ? "making" : "ready";
}

/** The card section, in the same four states as the logo. */
async function trackedCards(
  order: Parameters<typeof hasPaidCard>[0] & { trackingToken: string },
) {
  if (!isPaidOrder(order.status)) return null;
  const card = await findTrackedCard(order.trackingToken);
  const config = card?.config ?? null;
  const preview = config && {
    config,
    code:
      config.qr &&
      makeQr({
        business: config.logo.name,
        details: config.details,
        qr: config.qr,
      }),
  };
  if (!hasPaidCard(order)) {
    const priced = priceBranding(
      servicesForCard("name", order.items),
      paystackMode() === "off" ? [] : await cardOffers(),
    );
    return priced.ok
      ? { state: "offer" as const, preview, priceKobo: priced.totalKobo }
      : null;
  }
  if (!card) return { state: "choose" as const, preview };
  return card.status === "DELIVERED"
    ? {
        state: "ready" as const,
        preview,
        downloadsEnabled: r2Config() !== null,
      }
    : { state: "making" as const, preview };
}

/** The logo card: nothing, an offer, a choice to make, or the files. */
async function trackedLogo(
  order: Parameters<typeof hasPaidLogo>[0] & {
    logoDesign: { config: unknown; status: LogoDesignStatus } | null;
  },
) {
  if (!isPaidOrder(order.status)) return null;
  const design = order.logoDesign;
  const config = logoConfigSchema.safeParse(design?.config).data ?? null;
  if (!hasPaidLogo(order)) {
    const offer = await logoOffer();
    return offer
      ? { state: "offer" as const, config, priceKobo: offer.priceKobo }
      : null;
  }
  if (!design) return { state: "choose" as const, config };
  return design.status === "DELIVERED"
    ? {
        state: "ready" as const,
        config,
        downloadsEnabled: r2Config() !== null,
      }
    : { state: "making" as const, config };
}
export type TrackedOrder = NonNullable<
  Awaited<ReturnType<typeof getTrackedOrder>>
>;

/**
 * "Find my order": emails the tracker link to the order's own address when
 * the number and email match a paid order. The caller always shows the same
 * answer, so this never tells anyone whether an order exists.
 */
export async function requestTrackerLink(
  input: { number: number; email: string },
  context: { ip: string; now?: Date },
) {
  const now = context.now ?? new Date();
  await consumeRateLimit(
    db,
    "start.track-lookup",
    hashClientIp(context.ip),
    now,
  );
  const order = await db.order.findUnique({
    where: { number: input.number },
    select: { id: true, customerEmail: true, status: true },
  });
  if (
    !order ||
    order.status === "PENDING_PAYMENT" ||
    normalizeEmail(order.customerEmail) !== normalizeEmail(input.email)
  ) {
    return;
  }
  // One email per order per hour, however often it is asked for.
  const hour = Math.floor(now.getTime() / 3_600_000);
  await inngest.send({
    id: `tracker-link-${order.id}-${hour}`,
    name: TRACKER_LINK_EVENT,
    data: { orderId: order.id, requestKey: `${order.id}-${hour}` },
  });
}
