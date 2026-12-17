import type { ClerkProvider } from "@clerk/nextjs";
import type { ComponentProps } from "react";

type Appearance = NonNullable<
  ComponentProps<typeof ClerkProvider>["appearance"]
>;

/**
 * Our tokens (docs/ui-context.md) for every Clerk component: sign-in,
 * sign-up and the user menu. Clerk's styles go in the `clerk` layer, which
 * globals.css puts before Tailwind's utilities, so the classes below win.
 */
export const clerkAppearance: Appearance = {
  cssLayerName: "clerk",
  options: {
    // AuthFrame shows our logo above the card.
    logoPlacement: "none",
    socialButtonsVariant: "blockButton",
  },
  variables: {
    colorPrimary: "#1E7A3A",
    colorPrimaryForeground: "#FFFFFF",
    colorForeground: "#0F1B14",
    colorMutedForeground: "#55625A",
    colorBackground: "#FFFFFF",
    colorInput: "#FFFFFF",
    colorInputForeground: "#0F1B14",
    colorBorder: "#C9D1C2",
    colorNeutral: "#0F1B14",
    colorDanger: "#A33A1F",
    colorSuccess: "#1E7A3A",
    colorRing: "#1E7A3A",
    fontFamily: "var(--font-inter), Inter, sans-serif",
    fontFamilyButtons: "var(--font-inter), Inter, sans-serif",
    fontSize: "15px",
    borderRadius: "12px",
  },
  elements: {
    cardBox: "rounded-[20px] border border-border shadow-none",
    card: "shadow-none",
    headerTitle: "font-heading text-[22px] font-bold tracking-[-0.02em]",
    headerSubtitle: "text-muted-foreground",
    formButtonPrimary:
      "min-h-11 rounded-full bg-ink text-[15px] font-semibold text-white shadow-none hover:bg-ink-2",
    socialButtonsBlockButton:
      "min-h-11 rounded-full border-border-strong font-semibold",
    formFieldInput: "min-h-11 rounded-xl",
    footerActionLink: "font-semibold text-green hover:text-green-dark",
    userButtonAvatarBox: "size-9",
    userButtonPopoverCard: "rounded-[16px] border border-border",
  },
};
