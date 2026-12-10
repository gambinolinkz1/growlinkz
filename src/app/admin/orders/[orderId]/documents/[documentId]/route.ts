import * as Sentry from "@sentry/nextjs";

import { requireAdminSection } from "@/server/access";
import {
  ForbiddenError,
  NotFoundError,
  ServiceUnavailableError,
} from "@/server/errors";
import { openOrderDocument } from "@/server/services/order-documents";

/**
 * Opens a customer document: access check and audit log first, then a
 * redirect to a 5-minute signed R2 link. Never cached.
 */
export async function GET(
  _request: Request,
  ctx: RouteContext<"/admin/orders/[orderId]/documents/[documentId]">,
) {
  const { orderId, documentId } = await ctx.params;
  try {
    const viewer = await requireAdminSection("orders");
    const url = await openOrderDocument(viewer, { orderId, documentId });
    return new Response(null, {
      status: 303,
      headers: { Location: url, "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (error instanceof ForbiddenError) {
      return new Response("Forbidden", { status: 403 });
    }
    if (error instanceof NotFoundError) {
      return new Response("Not found", { status: 404 });
    }
    if (error instanceof ServiceUnavailableError) {
      return new Response("Document storage isn’t set up", { status: 503 });
    }
    Sentry.captureException(error, {
      tags: { action: "admin.order-document" },
    });
    return new Response("Something went wrong", { status: 500 });
  }
}
