import Link from "next/link";

import { LINKS } from "@/components/marketing/content";
import { cn } from "@/lib/utils";

const STEPS = [
  { n: 1, label: "Name & checks", href: "/start" },
  { n: 2, label: "Order & pay" },
  { n: 3, label: "Track" },
  { n: 4, label: "Logo", href: "/start/logo" },
  { n: 5, label: "Business card", href: "/start/cards" },
];

export function SetupHeader({
  current,
  showDone = true,
}: {
  current: number;
  /** Off where a visitor may not have done the earlier steps. */
  showDone?: boolean;
}) {
  return (
    <header className="border-b border-border bg-white">
      <div className="mx-auto flex max-w-[1248px] flex-wrap items-center justify-between gap-3.5 px-6 py-3.5">
        <Link
          href="/"
          className="flex items-center gap-2.5 text-ink no-underline"
        >
          <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true">
            <rect width="32" height="32" rx="9" fill="#0F1B14" />
            <path
              d="M9 21l5-5 4 4 6-8"
              stroke="#A7E08A"
              strokeWidth="2.6"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span className="font-heading text-xl font-bold">Growlinkz</span>
          <span className="ml-1 text-[13px] text-muted-foreground">
            Business setup
          </span>
        </Link>
        <nav aria-label="Setup steps">
          <ol className="flex flex-wrap gap-1.5">
            {STEPS.map((step) => {
              const active = step.n === current;
              const done = showDone && step.n < current;
              const className = cn(
                "flex items-center gap-2 rounded-full border px-3.5 py-2 text-sm font-semibold no-underline",
                active
                  ? "border-ink bg-ink text-white"
                  : done
                    ? "border-border bg-green-soft text-green-dark"
                    : "border-border bg-white text-muted-foreground",
              );
              const badge = (
                <span
                  className={cn(
                    "inline-flex size-[22px] items-center justify-center rounded-full text-xs",
                    active ? "bg-lime text-ink" : "text-ink",
                  )}
                >
                  {done ? (
                    <>
                      <span aria-hidden="true">✓</span>
                      <span className="sr-only">Done:</span>
                    </>
                  ) : (
                    step.n
                  )}
                </span>
              );
              return (
                <li key={step.n}>
                  {step.href ? (
                    <Link
                      href={step.href}
                      aria-current={active ? "step" : undefined}
                      className={className}
                    >
                      {badge}
                      {step.label}
                    </Link>
                  ) : (
                    // Later steps unlock as their pages ship.
                    <span
                      aria-current={active ? "step" : undefined}
                      className={className}
                    >
                      {badge}
                      {step.label}
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        </nav>
        <a
          href={LINKS.whatsapp}
          className="text-sm font-semibold text-green no-underline hover:text-green-dark"
        >
          Talk to us on WhatsApp
        </a>
      </div>
    </header>
  );
}
