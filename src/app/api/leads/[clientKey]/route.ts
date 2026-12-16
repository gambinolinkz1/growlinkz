import * as Sentry from "@sentry/nextjs";

import { clientIp } from "@/lib/client-ip";
import { checkLeadSender, receiveLead } from "@/server/services/lead-intake";

type Context = RouteContext<"/api/leads/[clientKey]">;

/** Only for an origin that has passed the client's allowlist. */
function corsHeaders(origin: string | null): Record<string, string> {
  return {
    "Cache-Control": "no-store",
    Vary: "Origin",
    ...(origin !== null && { "Access-Control-Allow-Origin": origin }),
  };
}

async function handle(
  request: Request,
  ctx: Context,
  answer: (clientId: string) => Promise<{ status: number; body: unknown }>,
  extraHeaders: Record<string, string> = {},
) {
  const origin = request.headers.get("origin");
  let allowed = false;
  try {
    const { clientKey } = await ctx.params;
    const sender = await checkLeadSender(clientKey, origin);
    allowed = sender.ok;
    const { status, body } = sender.ok ? await answer(sender.clientId) : sender;
    return new Response(body === null ? null : JSON.stringify(body), {
      status,
      headers: {
        ...corsHeaders(allowed ? origin : null),
        ...(body !== null && { "Content-Type": "application/json" }),
        ...(status === 429 && { "Retry-After": "3600" }),
        ...(allowed && extraHeaders),
      },
    });
  } catch (error) {
    Sentry.captureException(error, { tags: { action: "api.leads" } });
    return Response.json(
      { ok: false, message: "Something went wrong. Please try again." },
      { status: 500, headers: corsHeaders(allowed ? origin : null) },
    );
  }
}

/** A client website's contact form. */
export async function POST(request: Request, ctx: Context) {
  return handle(request, ctx, (clientId) =>
    receiveLead(clientId, request, clientIp(request.headers)),
  );
}

/** The browser asks first when the form is sent as JSON. */
export async function OPTIONS(request: Request, ctx: Context) {
  return handle(request, ctx, async () => ({ status: 204, body: null }), {
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "600",
  });
}
