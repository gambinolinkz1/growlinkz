import { openTrackedCardFile } from "@/server/services/card-files";
import { redirectToFile } from "@/server/signed-redirect";

/** The customer's download: 404 unless the order is paid and delivered. */
export async function GET(
  _request: Request,
  ctx: RouteContext<"/start/track/[token]/cards/[file]">,
) {
  const { token, file } = await ctx.params;
  return redirectToFile("start.card-file", () =>
    openTrackedCardFile(token, file),
  );
}
