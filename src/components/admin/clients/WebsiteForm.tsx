"use client";

import { saveWebsite } from "@/app/_actions/client-admin";
import {
  control,
  field,
  primaryButton,
} from "@/components/admin/orders/form-styles";
import { WEBSITE_LABELS } from "@/components/portal/Pill";
import { FormMessage } from "@/components/shell/FormMessage";
import { useSavedForm } from "@/hooks/use-saved-form";
import type { FormState } from "@/server/run-form-action";
import type { ClientDetail } from "@/server/services/clients-admin";

import { chosenFile, uploadFile } from "./upload-file";

async function save(_previous: FormState, form: FormData): Promise<FormState> {
  const clientId = String(form.get("clientId"));
  const file = chosenFile(form, "screenshot");
  try {
    return await saveWebsite({
      clientId,
      websiteStatus: form.get("websiteStatus"),
      websiteNote: form.get("websiteNote"),
      fileKey: file
        ? await uploadFile(clientId, "screenshot", file)
        : undefined,
    });
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Couldn’t save.",
    };
  }
}

export function WebsiteForm({
  client,
}: {
  client: Pick<
    ClientDetail,
    "id" | "websiteStatus" | "websiteNote" | "websiteShotAt"
  >;
}) {
  const { state, saving, form } = useSavedForm(save);
  return (
    <form {...form} className="flex flex-col gap-4">
      <input type="hidden" name="clientId" value={client.id} />
      {client.websiteShotAt && (
        // eslint-disable-next-line @next/next/no-img-element -- private file
        <img
          src={`/portal/files/${client.id}/screenshot?v=${client.websiteShotAt.getTime()}`}
          alt="The picture the client sees now"
          className="aspect-[16/10] w-full rounded-xl border border-border bg-bg object-cover object-top"
        />
      )}
      <label className={field}>
        Status
        <select
          name="websiteStatus"
          defaultValue={client.websiteStatus}
          className={control}
        >
          {Object.entries(WEBSITE_LABELS).map(([value, { label }]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <label className={field}>
        Last update note
        <textarea
          name="websiteNote"
          rows={3}
          maxLength={500}
          placeholder="e.g. Added the Ajah listings"
          defaultValue={client.websiteNote ?? ""}
          className={control}
        />
      </label>
      <label className={field}>
        {client.websiteShotAt ? "Replace the picture" : "Picture of the site"}
        <input
          // A saved picture empties this, so it isn't uploaded again.
          key={client.websiteShotAt?.getTime()}
          type="file"
          name="screenshot"
          accept="image/jpeg,image/png"
          className={control}
        />
        <span className="font-normal text-muted-foreground">
          JPG or PNG, about 1600 × 1000, under 10 MB.
        </span>
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={saving} className={primaryButton}>
          {saving ? "Saving…" : "Save website"}
        </button>
        <FormMessage state={state} />
      </div>
    </form>
  );
}
