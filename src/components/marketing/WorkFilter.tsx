"use client";

import { useState, type ReactNode } from "react";

import { cn } from "@/lib/utils";

import { WORK_FILTERS, type WorkFilterId } from "./content";

export type WorkItem = {
  id: string;
  categories: string[];
  card: ReactNode;
};

export function WorkFilter({
  heading,
  items,
  trailing,
}: {
  heading: ReactNode;
  items: WorkItem[];
  trailing: ReactNode;
}) {
  const [filter, setFilter] = useState<WorkFilterId>("all");
  const shown = items.filter(
    (item) => filter === "all" || item.categories.includes(filter),
  );

  return (
    <>
      <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
        {heading}
        <div
          role="group"
          aria-label="Filter projects"
          className="flex flex-wrap gap-2"
        >
          {WORK_FILTERS.map(({ id, label }) => {
            const active = filter === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(id)}
                className={cn(
                  "min-h-11 cursor-pointer rounded-full border px-[18px] py-[11px] text-[15px] font-semibold",
                  active
                    ? "border-ink bg-ink text-white"
                    : "border-border-strong bg-white text-ink hover:border-ink",
                )}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>
      <p className="sr-only" aria-live="polite">
        Showing {shown.length} projects
      </p>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(340px,100%),1fr))] gap-6">
        {shown.map((item) => (
          <div key={item.id}>{item.card}</div>
        ))}
        {trailing}
      </div>
    </>
  );
}
