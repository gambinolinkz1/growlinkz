"use client";

import { labelClass } from "@/components/start/form-fields";
import { cn } from "@/lib/utils";

const chip = (on: boolean) =>
  cn(
    "min-h-11 cursor-pointer rounded-full border px-3.5 text-sm font-semibold",
    on
      ? "border-ink bg-ink text-white"
      : "border-border-strong bg-white text-ink",
  );

/** A row of buttons where one is on. */
export function Choices<T extends string>({
  legend,
  options,
  value,
  onChange,
}: {
  legend: string;
  options: readonly { id: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <fieldset>
      <legend className={cn(labelClass, "mb-2")}>{legend}</legend>
      <div className="flex flex-wrap gap-1.5">
        {options.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            aria-pressed={id === value}
            onClick={() => onChange(id)}
            className={chip(id === value)}
          >
            {label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
