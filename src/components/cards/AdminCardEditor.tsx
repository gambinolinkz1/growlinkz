"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { replaceCard } from "@/app/_actions/cards";
import { ActionBar, limeButton } from "@/components/logo/ActionBar";
import type { CardConfig } from "@/lib/cards/config";
import type { LogoConfig } from "@/lib/logo/config";

import { CardBuilder } from "./CardBuilder";

/** OWNER and DESIGNER: saving makes new files and replaces the old ones. */
export function AdminCardEditor({
  orderId,
  start,
  logo,
}: {
  orderId: string;
  start: CardConfig;
  logo: LogoConfig | null;
}) {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [saving, startSaving] = useTransition();

  function save(config: CardConfig) {
    startSaving(async () => {
      const result = await replaceCard({ orderId, config });
      setMessage(result.ok ? null : result.message);
      setSaved(result.ok);
      if (result.ok) router.refresh();
    });
  }

  return (
    <CardBuilder start={start} ownLogo={logo} watermark={false}>
      {({ submit, problem }) => (
        <>
          <ActionBar
            title="Save and replace the files"
            text="We make every file again from this version. The customer sees it on their tracker and gets an update there."
            message={problem ?? message}
          >
            <button
              type="button"
              disabled={saving}
              onClick={() => submit(save)}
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
    </CardBuilder>
  );
}
