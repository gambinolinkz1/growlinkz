import { z } from "zod";

import { HEX } from "@/lib/logo/color";
import {
  fontProblem,
  toneMarkProblem,
  logoConfigSchema,
  type LogoConfig,
} from "@/lib/logo/config";
import { BODY_FONT, LOGO_FONTS, type LogoFontId } from "@/lib/logo/font-list";
import { missingChars } from "@/lib/logo/fonts";
import { normalizeWhatsapp } from "@/lib/validation/audit-request";

import { formatPhone, normalizeInstagram, normalizeWebsite } from "./contact";

/** Tenths of a millimetre, the unit every card is drawn in. */
export const CARD_SIZES = [
  {
    id: "us",
    label: "3.5 × 2 in",
    hint: "89 × 51 mm",
    width: 889,
    height: 508,
  },
  { id: "ng", label: "90 × 55 mm", hint: "", width: 900, height: 550 },
] as const;
export type CardSizeId = (typeof CARD_SIZES)[number]["id"];

export function getCardSize(id: CardSizeId) {
  return CARD_SIZES.find((size) => size.id === id) ?? CARD_SIZES[0];
}

export const CARD_TEMPLATES = [
  { id: "classic", label: "Classic" },
  { id: "split", label: "Modern split" },
  { id: "minimal", label: "Minimal" },
  { id: "bold", label: "Bold colour" },
  { id: "centre", label: "Centred" },
  { id: "corner", label: "Corner" },
  { id: "band", label: "Top band" },
  { id: "frame", label: "Fine frame" },
] as const;
export type CardTemplateId = (typeof CARD_TEMPLATES)[number]["id"];

export const QR_TYPES = [
  {
    id: "whatsapp",
    label: "Chat on WhatsApp",
    hint: "opens a chat with your number",
  },
  {
    id: "vcard",
    label: "Save my contact",
    hint: "adds you to their phone contacts",
  },
  { id: "website", label: "Visit website", hint: "opens your website" },
  {
    id: "instagram",
    label: "Follow on Instagram",
    hint: "opens your profile",
  },
] as const;
export type QrType = (typeof QR_TYPES)[number]["id"];

const idsOf = <T extends { id: string }>(list: readonly T[]) =>
  list.map((item) => item.id) as [T["id"], ...T["id"][]];

const line = (max: number) =>
  z
    .string()
    .transform((value) => value.normalize("NFC").trim().replace(/\s+/g, " "))
    .pipe(z.string().max(max, `Keep it under ${max + 1} characters.`));

/** Empty stays empty; anything else must pass `normalize`. */
const optional = (
  max: number,
  normalize: (raw: string) => string | null,
  message: string,
) =>
  line(max).transform((value, ctx) => {
    if (!value) return "";
    const result = normalize(value);
    if (result === null) {
      ctx.addIssue({ code: "custom", message });
      return z.NEVER;
    }
    return result;
  });

export const cardDetailsSchema = z.object({
  name: line(40).pipe(z.string().min(1, "Enter the name for the card.")),
  title: line(40),
  phone: optional(
    24,
    (raw) => (normalizeWhatsapp(raw) ? formatPhone(raw) : null),
    "Enter a valid phone number, e.g. 0803 123 4567.",
  ),
  email: optional(
    60,
    (raw) => z.email().safeParse(raw.toLowerCase()).data ?? null,
    "Enter a valid email, e.g. ada@example.com.",
  ),
  website: optional(
    80,
    normalizeWebsite,
    "Enter a web address, e.g. crestgate.com.ng.",
  ),
  address: line(90),
  instagram: optional(
    80,
    normalizeInstagram,
    "Enter an Instagram name, e.g. @crestgatehomes.",
  ),
});
export type CardDetails = z.output<typeof cardDetailsSchema>;

export const cardQrSchema = z.object({
  type: z.enum(idsOf(QR_TYPES)),
  side: z.enum(["front", "back"]),
  /** Typed into the WhatsApp chat for them. */
  message: line(120),
});
export type CardQr = z.output<typeof cardQrSchema>;

/** Which detail each code is made from, and what to say without it. */
const QR_NEEDS: Record<QrType, [keyof CardDetails, string] | null> = {
  whatsapp: ["phone", "Add your phone number for the WhatsApp code."],
  vcard: null,
  website: ["website", "Add your website for this code."],
  instagram: ["instagram", "Add your Instagram name for this code."],
};

export function qrProblem(details: CardDetails, type: QrType) {
  const need = QR_NEEDS[type];
  return need && !details[need[0]] ? need[1] : null;
}

const hex = z
  .string()
  .trim()
  .toLowerCase()
  .regex(HEX, "Use a colour like #1d2f5a.");

/**
 * Everything on a card. Saved as BusinessCardDesign.config; the preview and
 * the paid files are both drawn from it.
 */
export const cardConfigSchema = z
  .object({
    version: z.literal(1),
    /** "name" = the business name in plain letters, with no logo to buy. */
    mode: z.enum(["logo", "name"]),
    template: z.enum(idsOf(CARD_TEMPLATES)),
    size: z.enum(idsOf(CARD_SIZES)),
    /** Keeps its own colours and font: the card's are separate. */
    logo: logoConfigSchema,
    font: z.enum(idsOf(LOGO_FONTS)),
    primary: hex,
    accent: hex,
    details: cardDetailsSchema,
    qr: cardQrSchema.nullable(),
  })
  .superRefine((config, ctx) => {
    const fail = (path: (string | number)[], message: string) =>
      ctx.addIssue({ code: "custom", path, message });
    const { details, qr } = config;
    // Otherwise "name" mode would be a way to get a logo without paying.
    if (config.mode === "name" && config.logo.layout !== "wordmark") {
      fail(["logo"], "Pick a design again.");
    }
    const nameProblem = fontProblem(config.font, details.name);
    if (nameProblem) fail(["details", "name"], nameProblem);
    if (config.mode === "name") {
      const problem = fontProblem(
        config.font,
        config.logo.name + config.logo.tagline,
      );
      if (problem) fail(["logo", "name"], problem);
    }
    for (const key of ["title", "email", "website", "address"] as const) {
      const [missing] = missingChars(
        BODY_FONT.id,
        details[key] + details[key].toUpperCase(),
      );
      if (missing) {
        fail(
          ["details", key],
          toneMarkProblem(details[key]) ?? `We can’t print “${missing}”.`,
        );
      }
    }
    const problem = qr && qrProblem(details, qr.type);
    if (problem) fail(["qr"], problem);
  });
export type CardConfig = z.output<typeof cardConfigSchema>;

/** The business name set in plain letters, as a logo the composer can draw. */
export function nameOnlyLogo(
  name: string,
  look: { font: LogoFontId; primary: string; accent: string },
  tagline = "",
): LogoConfig {
  return {
    version: 1,
    name,
    tagline,
    ...look,
    icon: "house",
    layout: "wordmark",
    shape: "circle",
    uppercase: false,
    letterSpacing: 0,
    iconGap: 0.22,
  };
}

/** The logo as it appears on the card: in the card's colours. */
export function logoOnCard(config: CardConfig): LogoConfig {
  const { logo, primary, accent, mode, font } = config;
  return { ...logo, primary, accent, ...(mode === "name" ? { font } : {}) };
}

/** Where the builder starts, in the logo's colours and font. */
export function startingCard(
  logo: LogoConfig | null,
  business = "",
): CardConfig {
  const look = {
    font: logo?.font ?? ("montserrat" as const),
    primary: logo?.primary ?? "#1d2f5a",
    accent: logo?.accent ?? "#c9a227",
  };
  return {
    version: 1,
    mode: logo ? "logo" : "name",
    template: "classic",
    size: "us",
    logo: logo ?? nameOnlyLogo(business, look),
    ...look,
    details: {
      name: "",
      title: "",
      phone: "",
      email: "",
      website: "",
      address: "",
      instagram: "",
    },
    qr: { type: "vcard", side: "back", message: "" },
  };
}
