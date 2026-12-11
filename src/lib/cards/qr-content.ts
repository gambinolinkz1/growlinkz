import { normalizeWhatsapp } from "@/lib/validation/audit-request";

import type { CardDetails, CardQr } from "./config";
import { instagramUrl, websiteUrl } from "./contact";
import { buildVcard } from "./vcard";

export type QrInput = { business: string; details: CardDetails; qr: CardQr };

/**
 * What a contact code gives up, in order, when it has too much in it. The
 * .vcf file always keeps everything.
 */
const LEAVE_OUT = [
  {},
  { address: "", instagram: "" },
  { address: "", instagram: "", title: "", website: "" },
];
export const SHORTEST = LEAVE_OUT.length - 1;

/** Exactly what a phone reads. Throws if the detail it needs is missing. */
export function qrContent(
  { business, details, qr }: QrInput,
  /** 0 = everything, up to SHORTEST. Only contact codes get shorter. */
  shorter = 0,
): string {
  switch (qr.type) {
    case "whatsapp": {
      const phone = normalizeWhatsapp(details.phone);
      if (!phone) throw new Error("No phone number for the WhatsApp code");
      const text = qr.message && `?text=${encodeURIComponent(qr.message)}`;
      return `https://wa.me/${phone.slice(1)}${text}`;
    }
    case "vcard":
      return buildVcard({ ...details, ...LEAVE_OUT[shorter] }, business, {
        fold: false,
      });
    case "website":
      if (!details.website) throw new Error("No website for the code");
      return websiteUrl(details.website);
    case "instagram":
      if (!details.instagram) throw new Error("No Instagram name for the code");
      return instagramUrl(details.instagram);
  }
}
