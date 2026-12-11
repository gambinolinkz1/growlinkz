import { normalizeWhatsapp } from "@/lib/validation/audit-request";

import type { CardDetails } from "./config";
import { instagramUrl, websiteUrl } from "./contact";

/** RFC 2426: these separate fields, and a line break would start a new one. */
function escape(value: string) {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r\n|\r|\n/g, "\\n")
    .replace(/([,;])/g, "\\$1");
}

/** Long lines continue on the next one after a space, at 75 bytes. */
function foldLine(line: string) {
  const encoder = new TextEncoder();
  const lines: string[] = [];
  let current = "";
  let bytes = 0;
  for (const char of line) {
    const size = encoder.encode(char).length;
    if (bytes + size > 75) {
      lines.push(current);
      current = " ";
      bytes = 1;
    }
    current += char;
    bytes += size;
  }
  return [...lines, current].join("\r\n");
}

/**
 * A contact card (vCard 3.0, which iPhone and Android both import). Codes use
 * it unfolded, because some scanners don't join folded lines.
 */
export function buildVcard(
  details: CardDetails,
  business: string,
  { fold = true } = {},
) {
  const words = details.name.split(" ");
  const last = words.length > 1 ? (words.at(-1) ?? "") : "";
  const first = words.slice(0, last ? -1 : undefined).join(" ");
  const phone = normalizeWhatsapp(details.phone);
  const lines = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `N:${escape(last)};${escape(first)};;;`,
    `FN:${escape(details.name)}`,
    business && `ORG:${escape(business)}`,
    details.title && `TITLE:${escape(details.title)}`,
    phone && `TEL;TYPE=CELL,VOICE:${phone}`,
    details.email && `EMAIL;TYPE=INTERNET:${escape(details.email)}`,
    details.website && `URL:${websiteUrl(details.website)}`,
    details.address && `ADR;TYPE=WORK:;;${escape(details.address)};;;;`,
    details.instagram &&
      `X-SOCIALPROFILE;TYPE=instagram:${instagramUrl(details.instagram)}`,
    "END:VCARD",
  ].filter((line): line is string => !!line);
  return `${(fold ? lines.map(foldLine) : lines).join("\r\n")}\r\n`;
}
