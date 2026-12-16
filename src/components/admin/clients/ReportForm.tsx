"use client";

import { addReport } from "@/app/_actions/client-admin";
import {
  control,
  field,
  primaryButton,
} from "@/components/admin/orders/form-styles";
import { FormMessage } from "@/components/shell/FormMessage";
import { useSavedForm } from "@/hooks/use-saved-form";
import { MAX_REPORT_NUMBERS } from "@/lib/validation/client-admin";
import type { FormState } from "@/server/run-form-action";

import { chosenFile, uploadFile } from "./upload-file";

const LABELS = ["Leads", "Cost per lead", "Bookings", "Instagram followers"];
const ROWS = Array.from({ length: MAX_REPORT_NUMBERS }, (_, i) => i);

async function save(_previous: FormState, form: FormData): Promise<FormState> {
  const clientId = String(form.get("clientId"));
  const file = chosenFile(form, "pdf");
  if (!file) return { ok: false, message: "Choose the PDF." };
  const text = (name: string) => String(form.get(name) ?? "").trim();
  try {
    return await addReport({
      clientId,
      month: text("month"),
      headline: text("headline"),
      summary: text("summary"),
      // A suggested name with no value is a row nobody filled in.
      numbers: ROWS.map((i) => ({
        label: text(`value-${i}`) ? text(`label-${i}`) : "",
        value: text(`value-${i}`),
        note: text(`note-${i}`),
      })),
      fileKey: await uploadFile(clientId, "report", file),
    });
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Couldn’t save.",
    };
  }
}

export function ReportForm({
  clientId,
  defaultMonth,
}: {
  clientId: string;
  /** "2026-11" */
  defaultMonth: string;
}) {
  const { state, saving, form } = useSavedForm(save, { clear: true });
  return (
    <form {...form} className="flex flex-col gap-4">
      <input type="hidden" name="clientId" value={clientId} />
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={field}>
          Month
          <input
            type="month"
            name="month"
            required
            defaultValue={defaultMonth}
            className={control}
          />
        </label>
        <label className={field}>
          PDF (under 10 MB)
          <input
            type="file"
            name="pdf"
            required
            accept="application/pdf"
            className={control}
          />
        </label>
      </div>
      <label className={field}>
        Headline
        <input
          name="headline"
          required
          maxLength={140}
          placeholder="e.g. Leads grew by a third at a lower cost"
          className={control}
        />
      </label>
      <fieldset>
        <legend className="mb-1 text-[13px] font-semibold text-ink-2">
          Summary numbers (optional)
        </legend>
        <div className="flex flex-col gap-2">
          {ROWS.map((i) => (
            <div key={i} className="grid grid-cols-[3fr_2fr_3fr] gap-2">
              <input
                name={`label-${i}`}
                aria-label={`Number ${i + 1}: name`}
                defaultValue={LABELS[i]}
                maxLength={40}
                className={control}
              />
              <input
                name={`value-${i}`}
                aria-label={`Number ${i + 1}: value`}
                placeholder="Value"
                maxLength={20}
                className={control}
              />
              <input
                name={`note-${i}`}
                aria-label={`Number ${i + 1}: compared with`}
                placeholder="e.g. October: 96"
                maxLength={60}
                className={control}
              />
            </div>
          ))}
        </div>
      </fieldset>
      <label className={field}>
        Summary (optional)
        <textarea
          name="summary"
          rows={4}
          maxLength={2000}
          placeholder="What we did, what worked and the plan for next month"
          className={control}
        />
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={saving} className={primaryButton}>
          {saving ? "Uploading…" : "Save draft"}
        </button>
        <FormMessage state={state} />
      </div>
      <p className="text-[13px] text-muted-foreground">
        The client sees a report only after you publish it. Replacing a
        published month hides it until you publish it again.
      </p>
    </form>
  );
}
