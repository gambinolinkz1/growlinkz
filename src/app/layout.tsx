import type { Metadata } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import "./globals.css";

import { clerkAppearance } from "@/config/clerk-appearance";
import { getSiteUrl } from "@/lib/site-url";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
});

const description =
  "Growlinkz builds your website, grows your social pages, runs your ads and shows you exactly where every customer came from. Lagos, Nigeria.";

export const metadata: Metadata = {
  metadataBase: getSiteUrl(),
  title: {
    default: "Growlinkz — Websites, social growth and ads for Lagos businesses",
    template: "%s · Growlinkz",
  },
  description,
  applicationName: "Growlinkz",
  openGraph: {
    type: "website",
    siteName: "Growlinkz",
    locale: "en_NG",
    url: "/",
    description,
  },
  twitter: { card: "summary_large_image", description },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${spaceGrotesk.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <ClerkProvider appearance={clerkAppearance}>{children}</ClerkProvider>
      </body>
    </html>
  );
}
