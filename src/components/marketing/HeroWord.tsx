"use client";

import { useTicker } from "@/hooks/use-ticker";

import { HERO_WORDS } from "./content";

export function HeroWord() {
  const tick = useTicker(2400);
  const word = HERO_WORDS[tick % HERO_WORDS.length];

  return (
    <span className="inline-block min-w-[4ch] text-lime">
      {/* Screen readers get one stable word; the rotation is visual only. */}
      <span className="sr-only">{HERO_WORDS[0]}</span>
      <span
        key={word}
        aria-hidden="true"
        className="inline-block motion-safe:animate-fade-up"
      >
        {word}
      </span>
    </span>
  );
}
