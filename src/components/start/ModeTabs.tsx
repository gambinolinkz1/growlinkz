"use client";

import { useRef, type KeyboardEvent } from "react";

import { cn } from "@/lib/utils";

import type { Mode } from "./use-name-check";

const MODES: { id: Mode; label: string }[] = [
  { id: "have", label: "I have names" },
  { id: "suggest", label: "Suggest names for me" },
];

export function ModeTabs({
  mode,
  onChange,
}: {
  mode: Mode;
  onChange: (mode: Mode) => void;
}) {
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  function onTabKey(event: KeyboardEvent, index: number) {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    const next =
      (index + (event.key === "ArrowRight" ? 1 : -1) + MODES.length) %
      MODES.length;
    onChange(MODES[next].id);
    tabRefs.current[next]?.focus();
  }

  return (
    <div
      role="tablist"
      aria-label="How do you want to start"
      className="inline-flex self-start rounded-full bg-toggle p-1"
    >
      {MODES.map((m, i) => (
        <button
          key={m.id}
          ref={(el) => {
            tabRefs.current[i] = el;
          }}
          type="button"
          role="tab"
          id={`name-tab-${m.id}`}
          aria-selected={mode === m.id}
          aria-controls="name-check-panel"
          tabIndex={mode === m.id ? 0 : -1}
          onClick={() => onChange(m.id)}
          onKeyDown={(e) => onTabKey(e, i)}
          className={cn(
            "cursor-pointer rounded-full px-3.5 py-2.5 text-sm font-semibold whitespace-nowrap text-ink sm:px-[18px] sm:text-base",
            mode === m.id ? "bg-white" : "bg-transparent",
          )}
        >
          {m.label}
        </button>
      ))}
    </div>
  );
}
