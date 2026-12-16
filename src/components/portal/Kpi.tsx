import Link from "next/link";
import type { ReactNode } from "react";

const TONES = {
  good: "text-green",
  bad: "text-red-text",
  muted: "text-muted-foreground",
};

export function Kpi({
  label,
  value,
  note,
  tone = "muted",
  href,
}: {
  label: string;
  value: ReactNode;
  note: string;
  tone?: keyof typeof TONES;
  /** Makes the note a link to the page behind the number. */
  href?: string;
}) {
  return (
    <div className="rounded-2xl border border-border bg-white p-[18px]">
      <p className="text-[13px] text-muted-foreground">{label}</p>
      <p className="my-1 font-heading text-2xl leading-snug font-bold break-words">
        {value}
      </p>
      {href ? (
        <Link
          href={href}
          className="inline-flex min-h-6 items-center text-[13px] font-semibold text-green hover:text-green-dark"
        >
          {note}
        </Link>
      ) : (
        <p className={`text-[13px] font-semibold ${TONES[tone]}`}>{note}</p>
      )}
    </div>
  );
}

export function KpiGrid({ children }: { children: ReactNode }) {
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(190px,1fr))] gap-3.5">
      {children}
    </div>
  );
}
