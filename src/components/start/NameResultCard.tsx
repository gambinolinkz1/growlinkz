import { cn } from "@/lib/utils";
import type { NameCheckResult } from "@/server/services/check-name";

import { GuidanceLabel } from "./GuidanceLabel";
import { SearchCac } from "./SearchCac";
import { TONE_TEXT, VERDICT_PILL } from "./verdict";

export function NameResultCard({
  role,
  result,
}: {
  role: string;
  result: NameCheckResult;
}) {
  const pill = VERDICT_PILL[result.verdict];
  return (
    <article className="flex flex-col gap-3 rounded-[18px] border border-border bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-xs font-bold text-muted-foreground">{role}</div>
          <h2 className="text-2xl font-bold break-words">{result.name}</h2>
        </div>
        <span
          className={cn(
            "rounded-full px-3.5 py-1.5 text-sm font-bold",
            pill.className,
          )}
        >
          {pill.label}
        </span>
      </div>
      <dl className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        {result.checks.map((check) => (
          <div key={check.label} className="min-w-0 rounded-xl bg-bg p-3">
            <dt className="text-xs text-muted-foreground">{check.label}</dt>
            <dd className={cn("font-bold break-words", TONE_TEXT[check.tone])}>
              {check.href ? (
                <a
                  href={check.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline underline-offset-2"
                >
                  {check.value}
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              ) : (
                check.value
              )}
            </dd>
            <dd className="text-xs text-muted-foreground">{check.note}</dd>
          </div>
        ))}
      </dl>
      <p className="text-[13px] text-ink-3">{result.detail}</p>
      <SearchCac name={result.name} />
      <GuidanceLabel />
    </article>
  );
}
