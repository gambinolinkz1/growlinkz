import Link from "next/link";

import { LINKS, NAV_LINKS } from "./content";
import { LogoMark } from "./Logo";

export function Header() {
  return (
    <header className="mx-auto flex max-w-[1248px] flex-wrap items-center justify-between gap-4 px-6 py-[18px]">
      <a
        href="#top"
        className="flex items-center gap-2.5 text-white no-underline"
      >
        <LogoMark />
        <span className="font-heading text-[23px] font-bold">Growlinkz</span>
      </a>
      <nav
        aria-label="Main"
        className="flex flex-wrap gap-x-[26px] gap-y-2 text-[15px] font-medium"
      >
        {NAV_LINKS.map((link) => (
          <Link
            key={link.label}
            href={link.href}
            className="text-on-dark-link no-underline hover:text-white"
          >
            {link.label}
          </Link>
        ))}
      </nav>
      <div className="flex gap-2.5">
        <Link
          href={LINKS.signIn}
          className="rounded-full border border-line-dark-strong px-[18px] py-[11px] text-[15px] font-semibold text-white no-underline hover:border-on-dark-muted"
        >
          Client login
        </Link>
        <a
          href={LINKS.audit}
          className="rounded-full bg-lime px-[18px] py-[11px] text-[15px] font-semibold text-ink no-underline hover:bg-[#b8e8a0]"
        >
          Free audit
        </a>
      </div>
    </header>
  );
}
