import { clerkMiddleware } from "@clerk/nextjs/server";
import * as Sentry from "@sentry/nextjs";
import { NextResponse } from "next/server";

import { trackingTokenExists } from "@/server/services/tracking-tokens";

/** The tracker and the order's logo and card builders. */
const TRACKER = /^\/start\/track\/([^/]+)(?:\/(?:logo|cards))?\/?$/;

/**
 * With Cache Components the page's notFound() runs after the shell has been
 * sent with a 200, so an unknown tracker link is answered here instead.
 */
async function trackerNotFound(pathname: string) {
  const match = TRACKER.exec(pathname);
  if (!match) return false;
  try {
    return !(await trackingTokenExists(decodeURIComponent(match[1])));
  } catch (error) {
    // Let the page decide; it still shows not-found for a bad token.
    Sentry.captureException(error, { tags: { action: "proxy.tracker" } });
    return false;
  }
}

export default clerkMiddleware(async (_auth, request) => {
  if (await trackerNotFound(request.nextUrl.pathname)) {
    return NextResponse.rewrite(new URL("/_not-found", request.url), {
      status: 404,
      headers: { "X-Robots-Tag": "noindex, nofollow" },
    });
  }
});

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
