"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { replaceLogo } from "@/app/_actions/logo";
import type { LogoConfig } from "@/lib/logo/config";

import { ActionBar, limeButton } from "./ActionBar";
import { LogoBuilder } from "./LogoBuilder";
import type { LogoStart } from "./use-logo-builder";

/** OWNER and DESIGNER: saving makes new files and replaces the old ones. */
export function AdminLogoEditor({
  orderId,
  start,
}: {
  orderId: string;
  start: LogoStart;
}) {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [saving, startSaving] = useTransition();

  function save(config: LogoConfig) {
    startSaving(async () => {
      const result = await replaceLogo({ orderId, config });
      setMessage(result.ok ? null : result.message);
      setSaved(result.ok);
      if (result.ok) router.refresh();
    });
  }

  return (
    <LogoBuilder start={start} watermark={false}>
      {(logo) => (
        <>
          <ActionBar
            title="Save and replace the files"
            text="We make every file again from this version. The customer sees it on their tracker and gets an update there."
            message={message}
          >
            <button
              type="button"
              disabled={!logo || saving}
              onClick={() => logo && save(logo)}
              className={limeButton}
            >
              {saving ? "Saving…" : "Save and replace"}
            </button>
          </ActionBar>
          <p
            role="status"
            className="text-sm font-semibold text-green-dark empty:hidden"
          >
            {saved &&
              "Saved. The new files take about a minute; refresh to download them."}
          </p>
        </>
      )}
    </LogoBuilder>
  );
}
