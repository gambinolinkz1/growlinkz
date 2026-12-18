"use server";

import { revalidatePath } from "next/cache";

import { analyticsConnectionSchema } from "@/lib/validation/analytics";
import { clientIdSchema } from "@/lib/validation/client-admin";
import { requireAdminClient } from "@/server/access";
import { ValidationError } from "@/server/errors";
import { runFormAction, type FormState } from "@/server/run-form-action";
import {
  requestAnalyticsRefresh,
  saveAnalyticsConnection,
  testAnalyticsConnection,
} from "@/server/services/website-analytics-admin";

const refresh = (clientId: string) =>
  revalidatePath(`/admin/clients/${clientId}`);

export async function saveAnalyticsSettings(
  _previous: FormState,
  form: FormData,
) {
  return runFormAction(
    analyticsConnectionSchema,
    form,
    "admin.analytics-save",
    async (input) => {
      const { id } = await requireAdminClient(input.clientId);
      await saveAnalyticsConnection(id, input);
      refresh(input.clientId);
      return "Saved. The first sync starts in a minute.";
    },
  );
}

export async function testAnalytics(_previous: FormState, form: FormData) {
  return runFormAction(
    clientIdSchema,
    form,
    "admin.analytics-test",
    async ({ clientId }) => {
      await requireAdminClient(clientId);
      const result = await testAnalyticsConnection(clientId);
      // A refusal is an answer, not a crash: shown as a failed check.
      if (!result.ok) throw new ValidationError(result.message);
      return result.message;
    },
  );
}

export async function refreshAnalytics(_previous: FormState, form: FormData) {
  return runFormAction(
    clientIdSchema,
    form,
    "admin.analytics-refresh",
    async ({ clientId }) => {
      await requireAdminClient(clientId);
      await requestAnalyticsRefresh(clientId);
      refresh(clientId);
      return "Refresh started. New numbers show in a few minutes.";
    },
  );
}
