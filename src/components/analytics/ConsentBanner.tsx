"use client";

import { ANALYTICS_IDS, hasAnalytics } from "@/lib/analytics-config";
import { setConsent, useConsent } from "@/lib/consent";

export function ConsentBanner() {
  const consent = useConsent();
  if (!hasAnalytics(ANALYTICS_IDS) || consent !== null) return null;

  return (
    <div
      role="region"
      aria-label="Cookie choice"
      data-surface="dark"
      className="fixed inset-x-3 bottom-3 z-40 mx-auto flex max-w-[720px] flex-wrap items-center gap-4 rounded-2xl border border-line-dark bg-ink p-5 text-sm text-on-dark shadow-[0_20px_40px_-20px_rgba(0,0,0,.6)] sm:inset-x-6"
    >
      <p className="min-w-0 flex-[1_1_320px]">
        We’d like to use cookies from Google Analytics and Meta to see which ads
        and pages bring you here. Nothing loads unless you accept.
      </p>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => {
            // Scripts already running from an earlier "accept" only stop on reload.
            const loaded = Boolean(window.gtag || window.fbq);
            setConsent("denied");
            if (loaded) window.location.reload();
          }}
          className="min-h-11 cursor-pointer rounded-full border border-line-dark-strong px-5 font-semibold text-white hover:border-on-dark-muted"
        >
          Decline
        </button>
        <button
          type="button"
          onClick={() => setConsent("granted")}
          className="min-h-11 cursor-pointer rounded-full bg-lime px-5 font-semibold text-ink hover:bg-[#b8e8a0]"
        >
          Accept
        </button>
      </div>
    </div>
  );
}
