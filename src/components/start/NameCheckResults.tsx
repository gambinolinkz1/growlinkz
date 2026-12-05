"use client";

import { GuidanceLabel } from "./GuidanceLabel";
import { NameResultCard } from "./NameResultCard";
import { RegisterCta } from "./RegisterCta";
import { ScumlCard } from "./ScumlCard";
import { TestDataNotice } from "./TestDataNotice";
import type { NameCheck } from "./use-name-check";

export function NameCheckResults({
  result,
  checkedType,
  resultsRef,
}: Pick<NameCheck, "result" | "checkedType" | "resultsRef">) {
  return (
    <section
      aria-label="Check results"
      className="flex min-w-0 flex-[1.3_1_520px] flex-col gap-4"
    >
      <div
        ref={resultsRef}
        tabIndex={-1}
        aria-live="polite"
        className="flex flex-col gap-4 outline-none"
      >
        {result.status === "done" ? (
          <>
            {result.report.usesTestData && <TestDataNotice />}
            <NameResultCard role="FIRST CHOICE" result={result.report.first} />
            <NameResultCard role="BACKUP" result={result.report.backup} />
            <ScumlCard result={result.report.scuml} />
            <RegisterCta
              first={result.report.first.name}
              backup={result.report.backup.name}
              type={checkedType}
            />
          </>
        ) : (
          <div className="flex flex-col gap-2 rounded-[18px] border border-dashed border-border-strong bg-white/60 p-6">
            <h2 className="text-xl font-bold">Your results show here</h2>
            <p className="text-sm text-muted-foreground">
              We check each name against CAC, look for a matching domain and
              Instagram handle, and tell you if your business is likely to need
              SCUML.
            </p>
            <GuidanceLabel />
          </div>
        )}
      </div>
    </section>
  );
}
