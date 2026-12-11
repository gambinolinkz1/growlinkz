import "server-only";

import * as Sentry from "@sentry/nextjs";

import { cardConfigSchema } from "@/lib/cards/config";
import { CARD_FILES } from "@/lib/cards/files";
import { formatOrderNumber } from "@/lib/service-catalog";
import { isTrackingToken } from "@/lib/tracker-link";
import { db } from "@/server/db";
import { NotFoundError, ServiceUnavailableError } from "@/server/errors";
import { r2Config } from "@/server/integrations/r2/config";
import { putObject } from "@/server/integrations/r2/objects";
import { presignObject } from "@/server/integrations/r2/presign";
import {
  canEditOrderCard,
  canExportCard,
  hasPaidCard,
} from "@/server/services/card-access-logic";
import { renderCardFiles } from "@/server/services/card-render";
import { findOrderCard } from "@/server/services/card-store";
import type { OrderViewer } from "@/server/services/order-access-logic";
import {
  orderItemsSchema,
  storedFilesSchema,
} from "@/server/services/order-items";

const DOWNLOAD_URL_SECONDS = 5 * 60;
const FIELDS = { id: true, number: true, status: true, items: true } as const;

const withItems = <T extends { items: unknown }>(order: T) => ({
  ...order,
  items: orderItemsSchema.parse(order.items),
});

/**
 * Makes the print files of a paid card and stores them in the private
 * bucket. The only caller of renderCardFiles: nothing is drawn without a
 * watermark until canExportCard says so. Safe to run twice.
 */
export async function makeCardFiles(
  orderId: string,
): Promise<"delivered" | "not-paid" | "no-design" | "storage-off" | "stale"> {
  const found = await db.order.findUnique({
    where: { id: orderId },
    select: FIELDS,
  });
  const order = found && withItems(found);
  if (!order || !hasPaidCard(order)) return "not-paid";
  const design = await findOrderCard(orderId);
  if (!design) return "no-design";
  if (design.status === "DELIVERED") return "delivered";
  const config = cardConfigSchema.parse(design.config);
  if (!canExportCard(order, config.mode)) return "not-paid";
  if (design.status === "DRAFT") {
    await db.businessCardDesign.updateMany({
      where: { id: design.id, status: "DRAFT" },
      data: { status: "PAID" },
    });
  }

  const storage = r2Config();
  if (!storage) {
    Sentry.captureMessage("A paid card is waiting: R2 isn't set up", {
      level: "error",
      tags: { action: "card.files" },
      extra: { orderId },
    });
    return "storage-off";
  }
  const rendered = await renderCardFiles(config);
  const files = await Promise.all(
    CARD_FILES.map(async ({ kind, extension, contentType }) => {
      const key = `orders/${orderId}/cards/v${design.version}/${kind}.${extension}`;
      const body = new Uint8Array(rendered[kind]);
      await putObject(storage, key, { body, contentType });
      return { kind, key, sizeBytes: body.byteLength };
    }),
  );
  return db.$transaction(async (tx) => {
    // If a designer saved a newer version meanwhile, its own run finishes.
    const { count } = await tx.businessCardDesign.updateMany({
      where: { id: design.id, version: design.version, status: "PAID" },
      data: {
        status: "DELIVERED",
        files: { version: design.version, files },
      },
    });
    if (count === 0) return "stale";
    await tx.orderUpdate.create({
      data: {
        orderId,
        kind: "NOTE",
        message:
          design.version === 1
            ? "Your business card files are ready to download."
            : "We updated your business card. The new files are ready to download.",
        public: true,
      },
    });
    return "delivered";
  });
}

/** A 5-minute download link, only while the order is paid and delivered. */
async function signDownload(
  order: { id: string; number: number } & Parameters<typeof canExportCard>[0],
  kind: string,
) {
  const file = CARD_FILES.find((item) => item.kind === kind);
  const card = file && hasPaidCard(order) && (await findOrderCard(order.id));
  if (
    !file ||
    !card ||
    card.status !== "DELIVERED" ||
    !canExportCard(order, card.config?.mode ?? "logo")
  ) {
    throw new NotFoundError();
  }
  const stored = storedFilesSchema.parse(card.files);
  const key = stored.files.find((item) => item.kind === kind)?.key;
  if (!key) throw new NotFoundError();
  const storage = r2Config();
  if (!storage) throw new ServiceUnavailableError("Downloads are switched off");
  const name = `${formatOrderNumber(order.number)}-card-${kind}.${file.extension}`;
  return presignObject(storage, key, {
    method: "GET",
    expiresSeconds: DOWNLOAD_URL_SECONDS,
    query: {
      "response-content-disposition": `attachment; filename="${name}"`,
      "response-content-type": file.contentType,
    },
  });
}

/** For the customer, by their private tracking token. */
export async function openTrackedCardFile(token: string, kind: string) {
  const order = isTrackingToken(token)
    ? await db.order.findUnique({
        where: { trackingToken: token },
        select: FIELDS,
      })
    : null;
  if (!order) throw new NotFoundError();
  return signDownload(withItems(order), kind);
}

/** For the OWNER or a DESIGNER. */
export async function openOrderCardFile(
  viewer: OrderViewer,
  orderId: string,
  kind: string,
) {
  const found = await db.order.findUnique({
    where: { id: orderId },
    select: FIELDS,
  });
  const order = found && withItems(found);
  if (!order || !canEditOrderCard(viewer, order)) throw new NotFoundError();
  return signDownload(order, kind);
}
