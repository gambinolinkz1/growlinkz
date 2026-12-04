"use server";

import * as Sentry from "@sentry/nextjs";
import { headers } from "next/headers";
import { z } from "zod";

import { auditRequestSchema } from "@/lib/validation/audit-request";
import { RateLimitedError } from "@/server/errors";
import { submitAuditRequest } from "@/server/services/audit-requests";

export type AuditFormState =
  | { status: "idle" }
  | { status: "success" }
  | {
      status: "error";
      message: string;
      fieldErrors?: { business?: string[]; whatsapp?: string[] };
      values?: { business: string; whatsapp: string };
    };

function clientIp(headerList: Headers) {
  const forwarded = headerList.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || headerList.get("x-real-ip") || "unknown";
}

export async function requestAudit(
  _previous: AuditFormState,
  formData: FormData,
): Promise<AuditFormState> {
  // Honeypot: real visitors never see or fill this field.
  if (String(formData.get("website") ?? "") !== "") {
    return { status: "success" };
  }

  const values = {
    business: String(formData.get("business") ?? ""),
    whatsapp: String(formData.get("whatsapp") ?? ""),
  };
  const parsed = auditRequestSchema.safeParse(values);
  if (!parsed.success) {
    return {
      status: "error",
      message: "Please check the highlighted fields.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
      values,
    };
  }

  try {
    await submitAuditRequest(parsed.data, clientIp(await headers()));
    return { status: "success" };
  } catch (error) {
    if (error instanceof RateLimitedError) {
      return {
        status: "error",
        message:
          "We’ve already received a few requests from you. Please try again in an hour or message us on WhatsApp.",
        values,
      };
    }
    Sentry.captureException(error, { tags: { action: "audit-request" } });
    return {
      status: "error",
      message: "Something went wrong on our side. Please try again.",
      values,
    };
  }
}
