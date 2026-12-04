"use client";

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    fbq?: (...args: unknown[]) => void;
  }
}

/** Reports a lead to GA4 and Meta Pixel when they were loaded with consent. */
export function trackLead(source: string) {
  window.gtag?.("event", "generate_lead", { lead_source: source });
  window.fbq?.("track", "Lead", { content_name: source });
}
