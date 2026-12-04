// IDs are injected into inline scripts, so only well-formed values are used.
const GA4_ID = /^G-[A-Z0-9]{4,15}$/;
const META_PIXEL_ID = /^\d{8,20}$/;

export type AnalyticsIds = { ga4Id?: string; metaPixelId?: string };

export function readAnalyticsIds(env: {
  NEXT_PUBLIC_GA4_ID?: string;
  NEXT_PUBLIC_META_PIXEL_ID?: string;
}): AnalyticsIds {
  const ga4 = env.NEXT_PUBLIC_GA4_ID?.trim();
  const pixel = env.NEXT_PUBLIC_META_PIXEL_ID?.trim();
  return {
    ga4Id: ga4 && GA4_ID.test(ga4) ? ga4 : undefined,
    metaPixelId: pixel && META_PIXEL_ID.test(pixel) ? pixel : undefined,
  };
}

export function hasAnalytics(ids: AnalyticsIds) {
  return Boolean(ids.ga4Id || ids.metaPixelId);
}

// Next.js inlines NEXT_PUBLIC_* only when read by their full name.
export const ANALYTICS_IDS = readAnalyticsIds({
  NEXT_PUBLIC_GA4_ID: process.env.NEXT_PUBLIC_GA4_ID,
  NEXT_PUBLIC_META_PIXEL_ID: process.env.NEXT_PUBLIC_META_PIXEL_ID,
});
