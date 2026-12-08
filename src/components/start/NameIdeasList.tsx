import type { NameIdea } from "@/lib/ai/suggest-name-ideas";
import { cn } from "@/lib/utils";

import { GuidanceLabel } from "./GuidanceLabel";

export function NameIdeasList({
  ideas,
  chosen,
  onPick,
}: {
  ideas: NameIdea[];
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
      <p className="text-xs text-muted-foreground">
        These follow our naming rules. They haven’t been checked with CAC.
      </p>
      <ul className="flex flex-col gap-2">
        {ideas.map((idea) => {
          const used = chosen.includes(idea.name);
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
                <span className="text-xs text-muted-foreground">
                  {idea.ratingReason}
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
