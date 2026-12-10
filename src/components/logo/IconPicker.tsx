"use client";

import { createElement, useState } from "react";

import { fieldClass, labelClass } from "@/components/start/form-fields";
import { iconLabel, searchIcons, type LogoIcon } from "@/lib/logo/icons";
import { cn } from "@/lib/utils";

function IconGlyph({ icon }: { icon: LogoIcon }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="size-6 fill-none stroke-current"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {icon.nodes.map(([tag, attributes], i) =>
        createElement(tag, { key: i, ...attributes }),
      )}
    </svg>
  );
}

export function IconPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (icon: string) => void;
}) {
  const [query, setQuery] = useState("");
  const icons = searchIcons(query);
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor="icon-search" className={labelClass}>
        Icon: {iconLabel(value)}
      </label>
      <input
        id="icon-search"
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search, e.g. food, car, home"
        className={fieldClass}
      />
      <div
        role="group"
        aria-label="Icons"
        className="grid max-h-[212px] grid-cols-[repeat(auto-fill,minmax(44px,1fr))] gap-1 overflow-y-auto rounded-xl border border-border p-1.5"
      >
        {icons.map((icon) => (
          <button
            key={icon.name}
            type="button"
            aria-pressed={icon.name === value}
            aria-label={iconLabel(icon.name)}
            title={iconLabel(icon.name)}
            onClick={() => onChange(icon.name)}
            className={cn(
              "grid min-h-11 cursor-pointer place-items-center rounded-lg",
              icon.name === value
                ? "bg-ink text-white"
                : "text-ink hover:bg-bg",
            )}
          >
            <IconGlyph icon={icon} />
          </button>
        ))}
      </div>
      <p role="status" className="text-[13px] text-muted-foreground">
        {icons.length === 0
          ? "No icons match. Try a simpler word."
          : query.trim()
            ? `${icons.length} found`
            : ""}
      </p>
    </div>
  );
}
