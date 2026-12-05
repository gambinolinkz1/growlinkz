"use client";

import { ModeTabs } from "./ModeTabs";
import { NameCheckForm } from "./NameCheckForm";
import { NameCheckResults } from "./NameCheckResults";
import { useNameCheck } from "./use-name-check";

export function NameCheckTool() {
  const tool = useNameCheck();

  return (
    <>
      <section className="flex min-w-0 flex-[1_1_400px] flex-col gap-4">
        <div>
          <h1 className="text-[32px] leading-[1.1] font-bold sm:text-4xl">
            Find and check your business name
          </h1>
          <p className="mt-2 text-ink-3">
            Check two names before you pay CAC anything, see if you need SCUML,
            and get name ideas if you’re stuck.
          </p>
        </div>
        <ModeTabs mode={tool.values.mode} onChange={tool.set.setMode} />
        <NameCheckForm tool={tool} />
      </section>
      <NameCheckResults
        result={tool.result}
        checkedType={tool.checkedType}
        resultsRef={tool.resultsRef}
      />
    </>
  );
}
