"use server";

import * as Sentry from "@sentry/nextjs";
import { headers } from "next/headers";
import { z } from "zod";

import { clientIp } from "@/lib/client-ip";
import {
  trackerLookupSchema,
  uploadConfirmSchema,
  uploadRequestSchema,
} from "@/lib/validation/order-tracking";
import {
  NotFoundError,
  RateLimitedError,
  ServiceUnavailableError,
  ValidationError,
} from "@/server/errors";
import {
  confirmDocumentUpload,
  requestDocumentUpload,
} from "@/server/services/order-documents";
import { requestTrackerLink } from "@/server/services/order-tracker";

export type LookupState =
  | { status: "sent" }
  | {
      status: "error";
      message: string;
      fieldErrors?: { number?: string[]; email?: string[] };
    }
  | null;

/** Same answer whether or not an order matched: nothing is disclosed. */
export async function lookUpTracker(
  _previous: LookupState,
  formData: FormData,
): Promise<LookupState> {
  const parsed = trackerLookupSchema.safeParse({
    number: formData.get("number"),
    email: formData.get("email"),
  });
  if (!parsed.success) {
    return {
      status: "error",
      message: "Please check the highlighted fields.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }
  try {
    await requestTrackerLink(parsed.data, { ip: clientIp(await headers()) });
  } catch (error) {
    if (error instanceof RateLimitedError) {
      return {
        status: "error",
        message:
          "You’ve tried a few times. Please wait an hour, or message us on WhatsApp.",
      };
    }
    Sentry.captureException(error, { tags: { action: "start.track-lookup" } });
    return {
      status: "error",
      message: "Something went wrong. Please try again.",
    };
  }
  return { status: "sent" };
}

export type UploadStep<T> =
  { ok: true; data: T } | { ok: false; message: string };

function uploadError(
  error: unknown,
  action: string,
): { ok: false; message: string } {
  if (error instanceof ValidationError)
    return { ok: false, message: error.message };
  if (error instanceof RateLimitedError) {
    return {
      ok: false,
      message: "Too many uploads. Please try again in an hour.",
    };
  }
  if (error instanceof NotFoundError) {
    return {
      ok: false,
      message: "We couldn’t find this upload. Reload the page and try again.",
    };
  }
  if (error instanceof ServiceUnavailableError) {
    return {
      ok: false,
      message: "Uploads are off right now. Please send it on WhatsApp.",
    };
  }
  Sentry.captureException(error, { tags: { action } });
  return { ok: false, message: "The upload didn’t work. Please try again." };
}

export async function startDocumentUpload(
  input: unknown,
): Promise<UploadStep<{ documentId: string; uploadUrl: string }>> {
  const parsed = uploadRequestSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Please upload a JPG, PNG or PDF under 10 MB.",
    };
  }
  try {
    const data = await requestDocumentUpload(parsed.data, {
      ip: clientIp(await headers()),
    });
    return { ok: true, data };
  } catch (error) {
    return uploadError(error, "start.document-upload");
  }
}

export async function finishDocumentUpload(
  input: unknown,
): Promise<UploadStep<{ kind: string }>> {
  const parsed = uploadConfirmSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "We couldn’t find this upload. Reload the page and try again.",
    };
  }
  try {
    return { ok: true, data: await confirmDocumentUpload(parsed.data) };
  } catch (error) {
    return uploadError(error, "start.document-confirm");
  }
}
