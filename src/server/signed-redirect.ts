import "server-only";

import * as Sentry from "@sentry/nextjs";

import {
  ForbiddenError,
  NotFoundError,
  ServiceUnavailableError,
} from "@/server/errors";

/** Checks access, then redirects to a short-lived signed link. Not cached. */
export async function redirectToFile(
  action: string,
  sign: () => Promise<string>,
) {
  const headers = { "Cache-Control": "no-store" };
  try {
    return new Response(null, {
      status: 303,
      // The page's address may hold a tracking token: don't pass it on.
      headers: {
        ...headers,
        Location: await sign(),
        "Referrer-Policy": "no-referrer",
      },
    });
  } catch (error) {
    if (error instanceof ForbiddenError || error instanceof NotFoundError) {
      return new Response("Not found", { status: 404, headers });
    }
    if (error instanceof ServiceUnavailableError) {
      return new Response("Downloads aren’t set up yet", {
        status: 503,
        headers,
      });
    }
    Sentry.captureException(error, { tags: { action } });
    return new Response("Something went wrong", { status: 500, headers });
  }
}
