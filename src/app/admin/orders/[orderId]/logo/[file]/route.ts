import { requireAdminSection } from "@/server/access";
import { openOrderLogoFile } from "@/server/services/logo-files";
import { redirectToFile } from "@/server/signed-redirect";

/** OWNER and DESIGNER. */
export async function GET(
  _request: Request,
  ctx: RouteContext<"/admin/orders/[orderId]/logo/[file]">,
) {
  const { orderId, file } = await ctx.params;
  return redirectToFile("admin.logo-file", async () =>
    openOrderLogoFile(await requireAdminSection("orders"), orderId, file),
  );
}
