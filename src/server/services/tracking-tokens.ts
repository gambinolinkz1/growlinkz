import "server-only";

import { isTrackingToken } from "@/lib/tracker-link";
import { db } from "@/server/db";

/**
 * For Proxy: does this tracker link belong to an order? One indexed lookup,
 * so a bad link can get a real 404 before the page starts streaming.
 */
export async function trackingTokenExists(token: string) {
  if (!isTrackingToken(token)) return false;
  const order = await db.order.findUnique({
    where: { trackingToken: token },
    select: { id: true },
  });
  return order !== null;
}
