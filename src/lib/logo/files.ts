/** What a paid logo includes. Shown on the tracker and the order page. */
export const LOGO_FILES = [
  {
    kind: "svg",
    label: "Logo, SVG",
    hint: "For print and signs, any size",
    extension: "svg",
    contentType: "image/svg+xml",
  },
  {
    kind: "svg-dark",
    label: "Logo for dark backgrounds, SVG",
    hint: "Light colours, see-through",
    extension: "svg",
    contentType: "image/svg+xml",
  },
  {
    kind: "png-512",
    label: "Logo, PNG small",
    hint: "512 px, see-through",
    extension: "png",
    contentType: "image/png",
  },
  {
    kind: "png-1024",
    label: "Logo, PNG medium",
    hint: "1024 px, see-through",
    extension: "png",
    contentType: "image/png",
  },
  {
    kind: "png-2048",
    label: "Logo, PNG large",
    hint: "2048 px, see-through",
    extension: "png",
    contentType: "image/png",
  },
  {
    kind: "favicon",
    label: "Website icon",
    hint: "favicon.ico",
    extension: "ico",
    contentType: "image/x-icon",
  },
  {
    kind: "avatar",
    label: "Profile picture",
    hint: "1080 × 1080 for Instagram, Facebook and WhatsApp",
    extension: "png",
    contentType: "image/png",
  },
] as const;
export type LogoFileKind = (typeof LOGO_FILES)[number]["kind"];

export function getLogoFile(kind: string) {
  return LOGO_FILES.find((file) => file.kind === kind) ?? null;
}
