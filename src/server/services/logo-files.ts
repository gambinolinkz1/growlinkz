import "server-only";

import * as Sentry from "@sentry/nextjs";
import { z } from "zod";

import { logoConfigSchema } from "@/lib/logo/config";
import { getLogoFile, LOGO_FILES } from "@/lib/logo/files";
import { formatOrderNumber } from "@/lib/service-catalog";
import { isTrackingToken } from "@/lib/tracker-link";
import { db } from "@/server/db";
import { NotFoundError, ServiceUnavailableError } from "@/server/errors";
import { r2Config } from "@/server/integrations/r2/config";
import { putObject } from "@/server/integrations/r2/objects";
import { presignObject } from "@/server/integrations/r2/presign";
import {
  canEditOrderLogo,
  hasPaidLogo,
} from "@/server/services/logo-access-logic";
import { renderLogoFiles } from "@/server/services/logo-render";
import type { OrderViewer } from "@/server/services/order-access-logic";
import { orderItemsSchema } from "@/server/services/order-items";

const DOWNLOAD_URL_SECONDS = 5 * 60;

/** LogoDesign.files */
const storedFilesSchema = z.object({
  version: z.number().int(),
  files: z.array(
    z.object({ kind: z.string(), key: z.string(), sizeBytes: z.number() }),
  ),
});

/**
 * Makes the clean files of a paid logo and stores them in the private
 * bucket. The only caller of renderLogoFiles: nothing is drawn without a
 * watermark until hasPaidLogo says the order is paid. Safe to run twice.
 */
export async function makeLogoFiles(
  orderId: string,
): Promise<"delivered" | "not-paid" | "no-design" | "storage-off" | "stale"> {
  const order = await db.order.findUnique({
    where: { id: orderId },
    select: { status: true, items: true, logoDesign: true },
  });
  if (
    !order ||
    !hasPaidLogo({
      status: order.status,
      items: orderItemsSchema.parse(order.items),
    })
  ) {
    return "not-paid";
  }
  const design = order.logoDesign;
  if (!design) return "no-design";
  if (design.status === "DELIVERED") return "delivered";
  if (design.status === "DRAFT") {
    await db.logoDesign.updateMany({
      where: { id: design.id, status: "DRAFT" },
      data: { status: "PAID" },
    });
  }

  const storage = r2Config();
  if (!storage) {
    Sentry.captureMessage("A paid logo is waiting: R2 isn't set up", {
      level: "error",
      tags: { action: "logo.files" },
      extra: { orderId },
    });
    return "storage-off";
  }
  const rendered = await renderLogoFiles(logoConfigSchema.parse(design.config));
  const files = await Promise.all(
    LOGO_FILES.map(async ({ kind, extension, contentType }) => {
      const key = `orders/${orderId}/logo/v${design.version}/${kind}.${extension}`;
      const body = new Uint8Array(rendered[kind]);
      await putObject(storage, key, { body, contentType });
      return { kind, key, sizeBytes: body.byteLength };
    }),
  );
  return db.$transaction(async (tx) => {
    // If a designer saved a newer version meanwhile, its own run finishes.
    const { count } = await tx.logoDesign.updateMany({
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
            ? "Your logo files are ready to download."
            : "We updated your logo. The new files are ready to download.",
        public: true,
      },
    });
    return "delivered";
  });
}

type OrderForDownload = {
  number: number;
  status: Parameters<typeof hasPaidLogo>[0]["status"];
  items: unknown;
  logoDesign: { status: string; files: unknown } | null;
} | null;

/** A 5-minute download link, only while the order is paid and delivered. */
async function signDownload(order: OrderForDownload, kind: string) {
  const file = getLogoFile(kind);
  const paid =
    order &&
    hasPaidLogo({
      status: order.status,
      items: orderItemsSchema.parse(order.items),
    });
  const stored =
    paid && order.logoDesign?.status === "DELIVERED"
      ? storedFilesSchema.parse(order.logoDesign.files)
      : null;
  const key = stored?.files.find((item) => item.kind === kind)?.key;
  if (!order || !file || !key) throw new NotFoundError();
  const storage = r2Config();
  if (!storage) throw new ServiceUnavailableError("Downloads are switched off");
  const name = `${formatOrderNumber(order.number)}-logo-${kind}.${file.extension}`;
  return presignObject(storage, key, {
    method: "GET",
    expiresSeconds: DOWNLOAD_URL_SECONDS,
    query: {
      "response-content-disposition": `attachment; filename="${kind === "favicon" ? "favicon.ico" : name}"`,
      "response-content-type": file.contentType,
    },
  });
}

const DOWNLOAD_FIELDS = {
  number: true,
  status: true,
  items: true,
  logoDesign: { select: { status: true, files: true } },
} as const;

/** For the customer, by their private tracking token. */
export async function openTrackedLogoFile(token: string, kind: string) {
  const order = isTrackingToken(token)
    ? await db.order.findUnique({
        where: { trackingToken: token },
        select: DOWNLOAD_FIELDS,
      })
    : null;
  return signDownload(order, kind);
}

/** For the OWNER or a DESIGNER. */
export async function openOrderLogoFile(
  viewer: OrderViewer,
  orderId: string,
  kind: string,
) {
  const order = await db.order.findUnique({
    where: { id: orderId },
    select: DOWNLOAD_FIELDS,
  });
  if (
    !order ||
    !canEditOrderLogo(viewer, {
      status: order.status,
      items: orderItemsSchema.parse(order.items),
    })
  ) {
    throw new NotFoundError();
  }
  return signDownload(order, kind);
}
