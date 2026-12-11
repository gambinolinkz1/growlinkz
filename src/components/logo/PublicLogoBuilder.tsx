"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { saveLogo } from "@/app/_actions/logo";
import type { LogoConfig } from "@/lib/logo/config";
import { logoQuery } from "@/lib/logo/links";
import { formatNaira } from "@/lib/money";

import { ActionBar, limeButton, LOGO_KIT } from "./ActionBar";
import { LogoBuilder } from "./LogoBuilder";
import type { LogoStart } from "./use-logo-builder";

/** /start/logo: the logo is saved as a draft, then goes to a new order. */
export function PublicLogoBuilder({
  start,
  draftId,
  checkId,
  priceKobo,
}: {
  start: LogoStart;
  draftId: string | null;
  checkId: string | null;
  /** null while logos can only be ordered on WhatsApp. */
  priceKobo: number | null;
}) {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const [saving, startSaving] = useTransition();
  const [savedId, setSavedId] = useState(draftId);

  function saveThen(config: LogoConfig, nextPage: (id: string) => string) {
    startSaving(async () => {
      const saved = await saveLogo({ id: savedId, config });
      if (!saved.ok) {
        setMessage(saved.message);
        return;
      }
      setMessage(null);
      const { id } = saved.data;
      setSavedId(id);
      // So "Back" returns to this logo, not to an empty builder.
      window.history.replaceState(
        null,
        "",
        `/start/logo?${logoQuery({ check: checkId, design: id })}`,
      );
      router.push(nextPage(id));
    });
  }
  // A registration order always starts from a name check.
  const orderPage = (id: string) =>
    checkId
      ? `/start/order?${logoQuery({ check: checkId, logo: id })}`
      : `/start?${logoQuery({ logo: id })}`;

  return (
    <LogoBuilder start={start}>
      {(logo) => (
        <>
          <ActionBar
            title={`Get the files for ${logo?.name ?? "your logo"}`}
            text={
              <>
                {LOGO_KIT}
                {priceKobo !== null && (
                  <strong className="text-white">
                    {" "}
                    {formatNaira(priceKobo)}
                  </strong>
                )}
              </>
            }
            message={message}
          >
            <button
              type="button"
              disabled={!logo || saving}
              onClick={() => logo && saveThen(logo, orderPage)}
              className={limeButton}
            >
              {saving ? "Saving…" : "Add to order"}
            </button>
            <button
              type="button"
              disabled={!logo || saving}
              onClick={() =>
                logo &&
                saveThen(
                  logo,
                  (id) => `/start/cards?${logoQuery({ design: id })}`,
                )
              }
              className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full border border-line-dark px-[18px] py-3 font-semibold text-white hover:bg-ink-2 disabled:cursor-not-allowed disabled:opacity-70"
            >
              Make a business card
            </button>
          </ActionBar>
          <p className="text-sm text-muted-foreground">
            Already ordered with us?{" "}
            <Link
              href="/start/track"
              className="font-semibold text-green hover:text-green-dark"
            >
              Open your order
            </Link>{" "}
            and design the logo from there.
          </p>
        </>
      )}
    </LogoBuilder>
  );
}
