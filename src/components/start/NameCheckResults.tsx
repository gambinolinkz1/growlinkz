"use client";

import { GuidanceLabel } from "./GuidanceLabel";
import { NameResultCard } from "./NameResultCard";
import { RegisterCta } from "./RegisterCta";
import { LogoCta } from "./SavedLogo";
import { ScumlCard } from "./ScumlCard";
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
            <NameResultCard role="FIRST CHOICE" result={result.report.first} />
            <NameResultCard role="BACKUP" result={result.report.backup} />
            {result.report.scuml && <ScumlCard result={result.report.scuml} />}
            <RegisterCta
              first={result.report.first.name}
              backup={result.report.backup.name}
              type={checkedType}
              checkId={result.report.checkId}
              withScuml={result.report.scuml !== null}
            />
            {result.report.checkId && (
              <LogoCta checkId={result.report.checkId} />
            )}
          </>
        ) : (
          <div className="flex flex-col gap-2 rounded-[18px] border border-dashed border-border-strong bg-white/60 p-6">
            <h2 className="text-xl font-bold">Your results show here</h2>
            <p className="text-sm text-muted-foreground">
              We check each name against our naming rules, look up a matching
              domain, and tell you if your business is likely to need SCUML.
            </p>
            <GuidanceLabel />
          </div>
        )}
      </div>
    </section>
  );
}
