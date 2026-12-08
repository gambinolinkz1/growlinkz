import { cn } from "@/lib/utils";
import type { NameIdeaResult } from "@/server/services/names";

import { GuidanceLabel } from "./GuidanceLabel";
import { IDEA_TAG } from "./verdict";

export function NameIdeasList({
  ideas,
  usesTestData,
  chosen,
  onPick,
}: {
  ideas: NameIdeaResult[];
  usesTestData: boolean;
  chosen: string[];
  onPick: (name: string) => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-semibold">
        Name ideas{" "}
        <span className="font-normal text-muted-foreground">
          · tap to use as first choice, then backup
        </span>
      </p>
      {usesTestData && (
        <p className="text-xs text-amber-text">
          CAC tags use test data for now.
        </p>
      )}
      <ul className="flex flex-col gap-2">
        {ideas.map((idea) => {
          const used = chosen.includes(idea.name);
          const tag = IDEA_TAG[idea.verdict];
          return (
            <li key={idea.name}>
              <button
                type="button"
                aria-pressed={used}
                onClick={() => onPick(idea.name)}
                className={cn(
                  "flex w-full cursor-pointer flex-col gap-1 rounded-xl border p-3 text-left",
                  used
                    ? "border-lime bg-[#F1F7EC]"
                    : "border-border bg-white hover:bg-bg",
                )}
              >
                <span className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <span className="min-w-0 font-bold break-words">
                    {idea.name}
                  </span>
                  <span className="text-sm font-bold whitespace-nowrap">
                    {idea.rating}/10
                    <span className="sr-only"> rating</span>
                  </span>
                </span>
                <span className="block text-[13px] text-ink-3">
                  {idea.meaning}
                </span>
                <span className="flex flex-wrap justify-between gap-x-3 text-xs">
                  <span className="text-muted-foreground">
                    {idea.ratingReason}
                  </span>
                  <span className={cn("font-bold", tag.className)}>
                    CAC: {tag.label}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <GuidanceLabel />
    </div>
  );
}
