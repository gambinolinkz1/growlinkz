"use client";

import { useTicker } from "@/hooks/use-ticker";

import { LEAD_PINGS } from "./content";

export function LeadPing() {
  const tick = useTicker(2400);
  const ping = LEAD_PINGS[tick % LEAD_PINGS.length];

  return (
    <div key={tick} className="motion-safe:animate-fade-up">
      <div className="text-sm font-semibold">{ping.title}</div>
      <div className="text-xs text-on-dark-muted">{ping.detail}</div>
    </div>
  );
}
