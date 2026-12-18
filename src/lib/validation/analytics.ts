import { z } from "zod";

import { recordId } from "./fields";

/** "123456789", also pasted as "properties/123456789". Empty = none. */
const ga4PropertyId = z
  .string()
  .trim()
  .transform((value, ctx) => {
    if (!value) return null;
    const id = value.replace(/^properties\//, "");
    if (!/^\d{5,15}$/.test(id)) {
      ctx.addIssue({
        code: "custom",
        message:
          "The GA4 property ID is a number, e.g. 412345678 (Admin › Property details). Not the G-… measurement ID.",
      });
      return z.NEVER;
    }
    return id;
  });

/**
 * A Search Console property, as Google names it: "sc-domain:example.com" for
 * a domain property, or the exact URL-prefix property with its trailing "/".
 */
const searchConsoleSite = z
  .string()
  .trim()
  .transform((value, ctx) => {
    if (!value) return null;
    const domain = /^sc-domain:([a-z0-9-]+(\.[a-z0-9-]+)+)$/i.exec(value);
    if (domain) return `sc-domain:${domain[1].toLowerCase()}`;
    try {
      const url = new URL(value);
      if (url.protocol === "https:" || url.protocol === "http:") {
        const path = url.pathname.endsWith("/")
          ? url.pathname
          : `${url.pathname}/`;
        return `${url.origin}${path}`;
      }
    } catch {
      // Falls through to the message below.
    }
    ctx.addIssue({
      code: "custom",
      message:
        "Enter the Search Console property: sc-domain:example.com, or https://www.example.com/.",
    });
    return z.NEVER;
  });

export const analyticsConnectionSchema = z.object({
  clientId: recordId,
  ga4PropertyId,
  searchConsoleSite,
});
export type AnalyticsConnectionInput = z.output<
  typeof analyticsConnectionSchema
>;
