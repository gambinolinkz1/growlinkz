import * as Sentry from "@sentry/nextjs";

import {
  ForbiddenError,
  NotFoundError,
  ServiceUnavailableError,
} from "@/server/errors";

/** Runs a private file route: errors become status codes, nothing is cached. */
export async function fileResponse(
  action: string,
  open: () => Promise<Response>,
) {
  try {
    return await open();
  } catch (error) {
    // The same answer, so nobody learns which clients or files exist.
    if (error instanceof ForbiddenError || error instanceof NotFoundError) {
      return new Response("Not found", { status: 404 });
    }
    if (error instanceof ServiceUnavailableError) {
      return new Response("File storage isn’t set up", { status: 503 });
    }
    Sentry.captureException(error, { tags: { action } });
    return new Response("Something went wrong", { status: 500 });
  }
}

/** On to a short-lived signed link. */
export function redirectToFile(url: string) {
  return new Response(null, {
    status: 303,
    headers: { Location: url, "Cache-Control": "no-store" },
  });
}
