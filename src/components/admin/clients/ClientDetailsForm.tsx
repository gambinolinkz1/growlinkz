"use client";

import { saveClient } from "@/app/_actions/client-admin";
import {
  control,
  field,
  primaryButton,
} from "@/components/admin/orders/form-styles";
import { CLIENT_STATUS_LABELS } from "@/components/portal/Pill";
import { FormMessage } from "@/components/shell/FormMessage";
import { useSavedForm } from "@/hooks/use-saved-form";
import type { ClientDetail } from "@/server/services/clients-admin";

import { ClientFields, type ManagerOption } from "./ClientFields";

export function ClientDetailsForm({
  client,
  managers,
}: {
  client: Pick<
    ClientDetail,
    "id" | "name" | "plan" | "websiteUrl" | "manager" | "status" | "feeKobo"
  >;
  /** null for a MANAGER, who can't change the manager or the fee. */
  managers: ManagerOption[] | null;
}) {
  const { state, saving, form } = useSavedForm(saveClient);
  return (
    <form {...form} className="flex flex-col gap-4">
      <input type="hidden" name="clientId" value={client.id} />
      <div className="grid gap-4 sm:grid-cols-2">
        <ClientFields managers={managers} client={client} />
        {managers && (
          <label className={field}>
            Monthly fee (₦)
            <input
              name="feeKobo"
              inputMode="decimal"
              defaultValue={client.feeKobo / 100}
              className={control}
            />
          </label>
        )}
        <label className={field}>
          Status
          <select
            name="status"
            defaultValue={client.status}
            className={control}
          >
            {Object.entries(CLIENT_STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={saving} className={primaryButton}>
          {saving ? "Saving…" : "Save details"}
        </button>
        <FormMessage state={state} />
      </div>
    </form>
  );
}
