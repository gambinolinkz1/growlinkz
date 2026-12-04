"use client";

import { ANALYTICS_IDS, hasAnalytics } from "@/lib/analytics-config";
import { setConsent } from "@/lib/consent";

/** Re-opens the cookie choice; hidden when no analytics are configured. */
export function ConsentSettingsButton({ className }: { className?: string }) {
  if (!hasAnalytics(ANALYTICS_IDS)) return null;
  return (
    <button
      type="button"
      onClick={() => setConsent(null)}
      className={className}
    >
      Cookie settings
    </button>
  );
}
