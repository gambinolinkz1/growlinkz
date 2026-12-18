"use client";

import { useActionState } from "react";

import {
  refreshAnalytics,
  saveAnalyticsSettings,
  testAnalytics,
} from "@/app/_actions/analytics-admin";
import { Card } from "@/components/admin/orders/Card";
import {
  control,
  field,
  outlineButton,
  primaryButton,
} from "@/components/admin/orders/form-styles";
import { FormMessage } from "@/components/shell/FormMessage";
import { useSavedForm } from "@/hooks/use-saved-form";

import { CopyBox } from "./CopyBox";

export type ConnectionView = {
  ga4PropertyId: string | null;
  searchConsoleSite: string | null;
  serviceAccount: string | null;
  accountReady: boolean;
  /** Already in words: "Last synced 17 Dec, 04:02" or "Not synced yet". */
  syncedLabel: string;
  problem: string | null;
  problemSince: string | null;
};

function ActionButton({
  clientId,
  label,
  busyLabel,
  action,
}: {
  clientId: string;
  label: string;
  busyLabel: string;
  action: typeof testAnalytics;
}) {
  const [state, run, busy] = useActionState(action, null);
  return (
    <form action={run} className="flex flex-col items-start gap-2">
      <input type="hidden" name="clientId" value={clientId} />
      <button type="submit" disabled={busy} className={outlineButton}>
        {busy ? busyLabel : label}
      </button>
      <FormMessage state={state} />
    </form>
  );
}

export function ConnectionsCard({
  clientId,
  connection,
}: {
  clientId: string;
  connection: ConnectionView;
}) {
  const { state, saving, form } = useSavedForm(saveAnalyticsSettings);
  const connected = Boolean(
    connection.ga4PropertyId || connection.searchConsoleSite,
  );
  return (
    <Card title="Connections">
      <div className="flex flex-col gap-4 text-sm">
        {connection.problem && (
          <div
            role="alert"
            className="rounded-xl bg-red-soft p-3 text-red-text"
          >
            <p className="font-semibold">Data paused</p>
            <p>
              {connection.problem}
              {connection.problemSince && ` Since ${connection.problemSince}.`}
            </p>
          </div>
        )}
        {!connection.accountReady && (
          <p className="rounded-xl bg-amber-soft p-3 text-amber-text">
            The Google service account isn’t set on the server yet
            (GOOGLE_SA_EMAIL and GOOGLE_SA_KEY), so nothing can sync.
          </p>
        )}
        <p className="text-muted-foreground">
          Google Analytics and Search Console, read-only, synced every morning.{" "}
          {connected && connection.syncedLabel}
        </p>
        <form {...form} className="flex flex-col gap-3">
          <input type="hidden" name="clientId" value={clientId} />
          <label className={field}>
            GA4 property ID
            <input
              name="ga4PropertyId"
              defaultValue={connection.ga4PropertyId ?? ""}
              inputMode="numeric"
              placeholder="412345678"
              className={control}
            />
          </label>
          <label className={field}>
            Search Console property
            <input
              name="searchConsoleSite"
              defaultValue={connection.searchConsoleSite ?? ""}
              placeholder="sc-domain:example.com or https://www.example.com/"
              className={control}
            />
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" disabled={saving} className={primaryButton}>
              {saving ? "Saving…" : "Save"}
            </button>
            <FormMessage state={state} />
          </div>
        </form>
        <details className="rounded-xl border border-border p-3">
          <summary className="flex min-h-11 cursor-pointer items-center font-semibold">
            How to give us access (add as Viewer)
          </summary>
          <div className="mt-2 flex flex-col gap-3">
            {connection.serviceAccount ? (
              <CopyBox
                label="Service account email"
                text={connection.serviceAccount}
              />
            ) : (
              <p className="text-muted-foreground">
                Set GOOGLE_SA_EMAIL on the server to see the email here.
              </p>
            )}
            <ol className="flex list-decimal flex-col gap-1.5 pl-5">
              <li>
                Google Analytics: Admin › Property access management › + › Add
                users. Paste the email, role <strong>Viewer</strong>, untick
                “Notify”, Add.
              </li>
              <li>
                Copy the property ID from Admin › Property details (a number,
                not the G-… ID).
              </li>
              <li>
                Search Console: Settings › Users and permissions › Add user.
                Paste the email, permission <strong>Restricted</strong> (view
                only).
              </li>
              <li>
                Copy the property name from the property picker: sc-domain:… for
                a domain property, or the full https://…/ address.
              </li>
              <li>Save both above, then Test connection.</li>
            </ol>
          </div>
        </details>
        {connected && (
          <div className="flex flex-wrap items-start gap-3">
            <ActionButton
              clientId={clientId}
              label="Test connection"
              busyLabel="Asking Google…"
              action={testAnalytics}
            />
            <ActionButton
              clientId={clientId}
              label="Refresh now"
              busyLabel="Starting…"
              action={refreshAnalytics}
            />
          </div>
        )}
      </div>
    </Card>
  );
}
