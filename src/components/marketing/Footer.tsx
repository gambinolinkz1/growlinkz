import Link from "next/link";

import { ConsentSettingsButton } from "@/components/analytics/ConsentSettingsButton";

import { LINKS } from "./content";

const FOOTER_LINKS = [
  // From "/" so they also work on /privacy and /terms.
  { label: "Our work", href: `/${LINKS.work}` },
  { label: "Pricing", href: "/#pricing" },
  { label: "Client login", href: LINKS.signIn },
  { label: "Privacy", href: LINKS.privacy },
  { label: "Terms", href: LINKS.terms },
  // TODO(owner): swap the labels once the real profile links are in LINKS.
  { label: "[Instagram]", href: LINKS.instagram },
  { label: "[WhatsApp]", href: LINKS.whatsapp },
];

export function Footer() {
  return (
    <footer data-surface="dark" className="bg-ink text-on-dark-muted">
      <div className="mx-auto flex max-w-[1248px] flex-wrap justify-between gap-6 px-6 py-10 text-sm">
        <div className="flex flex-col gap-1.5">
          <span className="font-heading text-xl font-bold text-white">
            Growlinkz
          </span>
          <span>
            Websites, social growth, ads and leads for Lagos businesses.
          </span>
          <span>
            Growlinkz is a trading name of Stereolinkz Global Services Ltd.
          </span>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap items-start gap-5">
          {FOOTER_LINKS.map((link) => (
            <Link
              key={link.label}
              href={link.href}
              className="text-on-dark-link underline hover:text-white"
            >
              {link.label}
            </Link>
          ))}
          <ConsentSettingsButton className="cursor-pointer text-on-dark-link underline hover:text-white" />
        </nav>
      </div>
    </footer>
  );
}
