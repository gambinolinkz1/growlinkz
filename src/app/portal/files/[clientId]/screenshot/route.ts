import { requirePortalAccess } from "@/server/access";
import { fileResponse, redirectToFile } from "@/server/file-response";
import { openScreenshot } from "@/server/services/client-files";

export async function GET(
  _request: Request,
  ctx: RouteContext<"/portal/files/[clientId]/screenshot">,
) {
  return fileResponse("portal.screenshot", async () => {
    const { clientId } = await ctx.params;
    await requirePortalAccess(clientId, "website");
    return redirectToFile(await openScreenshot(clientId));
  });
}
