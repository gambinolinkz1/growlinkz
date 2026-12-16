import { lagosDay } from "@/lib/lagos-time";
import { leadsToCsv } from "@/lib/leads";
import { leadFiltersSchema } from "@/lib/validation/portal";
import { requirePortalAccess } from "@/server/access";
import { fileResponse } from "@/server/file-response";
import { listLeadsForExport } from "@/server/services/leads";

/**
 * The leads as CSV, with the page's filters. The path has no ".csv" because
 * Proxy skips file-like paths, and without it there is no session to check.
 */
export async function GET(
  request: Request,
  ctx: RouteContext<"/portal/files/[clientId]/leads">,
) {
  return fileResponse("portal.leads-csv", async () => {
    const { clientId } = await ctx.params;
    await requirePortalAccess(clientId, "leads");
    const { searchParams } = new URL(request.url);
    const filters = leadFiltersSchema.parse({
      status: searchParams.get("status") ?? undefined,
      q: searchParams.get("q") ?? undefined,
    });
    return new Response(
      leadsToCsv(await listLeadsForExport(clientId, filters)),
      {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="leads-${lagosDay(new Date())}.csv"`,
          "Cache-Control": "no-store",
        },
      },
    );
  });
}
