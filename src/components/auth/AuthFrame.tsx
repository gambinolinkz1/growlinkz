import Link from "next/link";
import type { ReactNode } from "react";

import { LegalLinks } from "@/components/legal/LegalLinks";
import { LogoMark } from "@/components/marketing/Logo";

/** Our logo and promise above Clerk's card, and the legal links below. */
export function AuthFrame({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-5 bg-bg px-6 py-10">
      <div className="flex flex-col items-center gap-2 text-center">
        <Link
          href="/"
          className="flex min-h-11 items-center gap-2.5 text-ink no-underline"
        >
          <LogoMark className="size-[34px]" />
          <span className="font-heading text-[23px] font-bold">Growlinkz</span>
        </Link>
        <p className="max-w-[340px] text-[15px] text-ink-3">
          Track orders, files and your growth in one place
        </p>
      </div>
      {children}
      <LegalLinks className="text-center" />
    </main>
  );
}
