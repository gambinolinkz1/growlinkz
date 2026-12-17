import Link from "next/link";
import type { ReactNode } from "react";

import { Footer } from "@/components/marketing/Footer";
import { LogoMark } from "@/components/marketing/Logo";
import { LEGAL } from "@/config/legal";

/** The frame of /privacy and /terms. */
export function LegalPage({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col bg-bg text-ink">
      <header className="border-b border-border bg-white">
        <div className="mx-auto flex max-w-[1248px] flex-wrap items-center justify-between gap-3 px-6 py-3.5">
          <Link
            href="/"
            className="flex min-h-11 items-center gap-2.5 text-ink no-underline"
          >
            <LogoMark className="size-[30px]" />
            <span className="font-heading text-xl font-bold">Growlinkz</span>
          </Link>
          <nav
            aria-label="Legal"
            className="flex gap-5 text-[15px] font-medium"
          >
            <Link href="/privacy" className="py-2.5 text-ink-2 hover:text-ink">
              Privacy
            </Link>
            <Link href="/terms" className="py-2.5 text-ink-2 hover:text-ink">
              Terms
            </Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-[760px] flex-1 px-6 py-10">
        <p className="mb-4 inline-flex rounded-full bg-amber-soft px-3 py-1 text-[13px] font-semibold text-amber-text">
          Draft — pending legal review
        </p>
        <h1 className="font-heading text-[30px] leading-tight font-bold tracking-[-0.02em]">
          {title}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Last updated {LEGAL.updated}
        </p>
        <div className="mt-8 flex flex-col gap-8 text-[15px] leading-relaxed text-ink-3">
          {children}
        </div>
      </main>
      <Footer />
    </div>
  );
}

export function LegalSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-heading text-[19px] font-bold text-ink">{title}</h2>
      {children}
    </section>
  );
}

export function LegalList({ items }: { items: readonly ReactNode[] }) {
  return (
    <ul className="flex list-disc flex-col gap-1.5 pl-5">
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  );
}

/** Our contact email as a link. */
export function ContactEmail() {
  return (
    <a href={`mailto:${LEGAL.email}`} className="text-green underline">
      {LEGAL.email}
    </a>
  );
}
