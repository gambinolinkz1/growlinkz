"use client";

import { requestChange } from "@/app/_actions/portal";
import { FormMessage } from "@/components/shell/FormMessage";
import { useSavedForm } from "@/hooks/use-saved-form";

import { darkButton } from "./styles";

export function ChangeRequestForm({ clientId }: { clientId: string }) {
  const {
    state,
    saving: sending,
    form,
  } = useSavedForm(requestChange, { clear: true });
  return (
    <form {...form} className="mt-3 flex flex-col gap-2.5">
      <input type="hidden" name="clientId" value={clientId} />
      <label htmlFor="change-details" className="text-sm font-semibold">
        Request a change
      </label>
      <textarea
        id="change-details"
        name="details"
        rows={3}
        required
        maxLength={2000}
        placeholder="e.g. Add the new Ajah listing to the homepage"
        className="w-full rounded-xl border border-border-strong bg-white px-3 py-2.5 placeholder:text-muted-foreground"
      />
      <button type="submit" disabled={sending} className={darkButton}>
        {sending ? "Sending…" : "Send request"}
      </button>
      <FormMessage state={state} />
    </form>
  );
}
