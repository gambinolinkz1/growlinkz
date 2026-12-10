"use client";

import type { Ref } from "react";

import { LAYOUTS, type LogoConfig } from "@/lib/logo/config";
import { getFont } from "@/lib/logo/fonts";
import { iconLabel } from "@/lib/logo/icons";

import { LogoPreview } from "./LogoPreview";

function describe(idea: LogoConfig) {
  const layout = LAYOUTS.find(({ id }) => id === idea.layout)?.label;
  return [
    layout,
    getFont(idea.font).label,
    ...(idea.layout === "wordmark" ? [] : [iconLabel(idea.icon)]),
  ].join(", ");
}

export function LogoIdeas({
  ideas,
  onPick,
  onShowMore,
  headingRef,
}: {
  ideas: LogoConfig[];
  onPick: (idea: LogoConfig) => void;
  /** null once every page is shown. */
  onShowMore: (() => void) | null;
  headingRef: Ref<HTMLHeadingElement>;
}) {
  return (
    <section aria-labelledby="ideas-heading" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2
          id="ideas-heading"
          ref={headingRef}
          tabIndex={-1}
          className="text-xl font-bold outline-none"
        >
          Your logo ideas
        </h2>
        <span className="text-[13px] text-muted-foreground">
          Pick one to change it. Your name is set in real fonts.
        </span>
      </div>
      {ideas.length === 0 ? (
        <div className="rounded-[18px] border border-dashed border-border-strong bg-white/60 p-6">
          <p className="text-sm text-muted-foreground">
            Tell us your name and what you do, then press “Show me logos”. You
            get 12 ideas at a time, free.
          </p>
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-3 xl:grid-cols-3">
          {ideas.map((idea, i) => (
            <li key={i}>
              <button
                type="button"
                aria-label={`Edit idea ${i + 1}: ${describe(idea)}`}
                onClick={() => onPick(idea)}
                className="block w-full cursor-pointer overflow-hidden rounded-[18px] border-2 border-border bg-white hover:border-green"
              >
                <LogoPreview config={idea} className="h-[130px] sm:h-[160px]" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {onShowMore && (
        <button
          type="button"
          onClick={onShowMore}
          className="min-h-11 cursor-pointer self-center rounded-full border border-ink bg-white px-6 font-semibold text-ink hover:bg-bg"
        >
          Show 12 more
        </button>
      )}
    </section>
  );
}
