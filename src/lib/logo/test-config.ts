import type { LogoConfig } from "./config";

/** A valid logo for tests. */
export const testLogo = (changes: Partial<LogoConfig> = {}): LogoConfig => ({
  version: 1,
  name: "Crestgate Homes",
  tagline: "",
  font: "montserrat",
  primary: "#1d2f5a",
  accent: "#c9a227",
  icon: "house",
  layout: "icon-left",
  shape: "circle",
  uppercase: false,
  letterSpacing: 0,
  iconGap: 0.22,
  ...changes,
});
