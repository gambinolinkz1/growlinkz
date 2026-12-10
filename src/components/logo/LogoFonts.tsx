import { logoFontCss } from "@/lib/logo/fonts";

/** Makes the logo fonts available; each file loads only when it's used. */
export function LogoFonts() {
  return (
    <style href="logo-fonts" precedence="default">
      {logoFontCss()}
    </style>
  );
}
