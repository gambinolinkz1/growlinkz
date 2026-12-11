import { requireAdminSection } from "@/server/access";
import { openOrderCardFile } from "@/server/services/card-files";
import { redirectToFile } from "@/server/signed-redirect";

/** OWNER and DESIGNER. */
export async function GET(
  _request: Request,
  ctx: RouteContext<"/admin/orders/[orderId]/cards/[file]">,
) {
  const { orderId, file } = await ctx.params;
  return redirectToFile("admin.card-file", async () =>
    openOrderCardFile(await requireAdminSection("orders"), orderId, file),
  );
}
