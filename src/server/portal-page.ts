import "server-only";

import { notFound, redirect } from "next/navigation";

import { requirePortalAccess } from "@/server/access";
import type { PortalPage } from "@/server/access-policy";
import { ForbiddenError } from "@/server/errors";
import { getPortalContext } from "@/server/services/portal";

/**
 * The top of every portal page: the open client, after requireClientAccess.
 * People without a client go to "My orders".
 */
export async function openPortalPage(page: PortalPage) {
  const context = await getPortalContext();
  if (!context?.client) redirect("/portal");
  try {
    await requirePortalAccess(context.client.id, page);
  } catch (error) {
    if (error instanceof ForbiddenError) notFound();
    throw error;
  }
  return { ...context, client: context.client };
}
