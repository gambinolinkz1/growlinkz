"use client";

import { addClient } from "@/app/_actions/client-admin";
import { primaryButton } from "@/components/admin/orders/form-styles";
import { FormMessage } from "@/components/shell/FormMessage";
import { useSavedForm } from "@/hooks/use-saved-form";

import { ClientFields, type ManagerOption } from "./ClientFields";

export function AddClientForm({
  managers,
}: {
  managers: ManagerOption[] | null;
}) {
  const { state, saving, form } = useSavedForm(addClient);
  return (
    <form {...form} className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <ClientFields managers={managers} />
      </div>
      {!managers && (
        <p className="text-sm text-muted-foreground">
          You’ll be the account manager.
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={saving} className={primaryButton}>
          {saving ? "Adding…" : "Add client"}
        </button>
        <FormMessage state={state} />
      </div>
    </form>
  );
}
