"use client";

import { cn } from "@/lib/utils";
import { FEELS } from "@/server/services/names-logic";

import { labelClass } from "./form-fields";
import { NameIdeasList } from "./NameIdeasList";
import type { NameCheck } from "./use-name-check";

/** "Suggest names for me": feel chips, the suggest button and the ideas. */
export function NameIdeasPanel({ tool }: { tool: NameCheck }) {
  const { feels, first, backup } = tool.values;
  const { ideas, ideasError, ideasTestData, suggesting } = tool.ideas;

  return (
    <>
      <fieldset className="flex flex-col gap-2">
        <legend className={cn(labelClass, "mb-2")}>Pick a feel</legend>
        <div className="flex flex-wrap gap-2">
          {FEELS.map((feel) => {
            const on = feels.includes(feel);
            return (
              <button
                key={feel}
                type="button"
                aria-pressed={on}
                onClick={() => tool.toggleFeel(feel)}
                className={cn(
                  "min-h-10 cursor-pointer rounded-full border px-3.5 py-2 text-sm font-semibold",
                  on
                    ? "border-ink bg-ink text-white"
                    : "border-border-strong bg-white text-ink",
                )}
              >
                {feel}
              </button>
            );
          })}
        </div>
      </fieldset>
      <button
        type="button"
        onClick={tool.suggest}
        disabled={suggesting}
        className="min-h-11 cursor-pointer self-start rounded-full border border-ink bg-white px-5 py-2.5 font-semibold text-ink hover:bg-bg disabled:cursor-wait disabled:opacity-70"
      >
        {suggesting ? "Thinking of names…" : "Suggest names"}
      </button>
      <p
        aria-live="polite"
        className="text-sm font-semibold text-red-text empty:hidden"
      >
        {ideasError ?? ""}
      </p>
      {ideas && (
        <NameIdeasList
          ideas={ideas}
          usesTestData={ideasTestData}
          chosen={[first, backup]}
          onPick={tool.pickIdea}
        />
      )}
    </>
  );
}
