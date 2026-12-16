import { requirePortalAccess } from "@/server/access";
import { fileResponse, redirectToFile } from "@/server/file-response";
import { openReport } from "@/server/services/client-files";

/**
 * Downloads the PDF, or with ?view opens it in the browser. Only the team can
 * open a draft's.
 */
export async function GET(
  request: Request,
  ctx: RouteContext<"/portal/files/[clientId]/reports/[reportId]">,
) {
  return fileResponse("portal.report", async () => {
    const { clientId, reportId } = await ctx.params;
    const user = await requirePortalAccess(clientId, "reports");
    const view = new URL(request.url).searchParams.has("view");
    return redirectToFile(
      await openReport(clientId, reportId, {
        how: view ? "inline" : "attachment",
        drafts: user.agencyRole !== null,
      }),
    );
  });
}
