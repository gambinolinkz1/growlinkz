import { openTrackedLogoFile } from "@/server/services/logo-files";
import { redirectToFile } from "@/server/signed-redirect";

/** The customer's download: 404 unless the order is paid and delivered. */
export async function GET(
  _request: Request,
  ctx: RouteContext<"/start/track/[token]/logo/[file]">,
) {
  const { token, file } = await ctx.params;
  return redirectToFile("start.logo-file", () =>
    openTrackedLogoFile(token, file),
  );
}
