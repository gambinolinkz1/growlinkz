/** What a paid business card includes. Shown on the tracker and in admin. */
export const CARD_FILES = [
  {
    kind: "print-pdf",
    label: "Print-ready PDF",
    hint: "Front and back, 3 mm bleed and crop marks. Send this to your printer",
    extension: "pdf",
    contentType: "application/pdf",
  },
  {
    kind: "front-png",
    label: "Front, PNG",
    hint: "300 dpi, to share online",
    extension: "png",
    contentType: "image/png",
  },
  {
    kind: "back-png",
    label: "Back, PNG",
    hint: "300 dpi, to share online",
    extension: "png",
    contentType: "image/png",
  },
  {
    kind: "contact",
    label: "Contact card",
    hint: "A .vcf file people can save to their phone",
    extension: "vcf",
    contentType: "text/vcard; charset=utf-8",
  },
] as const;
export type CardFileKind = (typeof CARD_FILES)[number]["kind"];
