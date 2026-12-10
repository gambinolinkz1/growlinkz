"use client";

import { useId, useState } from "react";

import { fieldClass, labelClass } from "@/components/start/form-fields";
import { HEX } from "@/lib/logo/color";
import { cn } from "@/lib/utils";

/** A colour wheel plus a hex box. Only complete colours reach the logo. */
export function ColorField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (hex: string) => void;
}) {
  const id = useId();
  const [text, setText] = useState(value);
  const typed = text.trim().toLowerCase();
  const hex = typed.startsWith("#") ? typed : `#${typed}`;
  const invalid = !HEX.test(hex);

  return (
    <div className="min-w-0">
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <div className="mt-1.5 flex gap-1.5">
        <input
          type="color"
          value={value}
          aria-label={`${label} picker`}
          onChange={(e) => {
            setText(e.target.value);
            onChange(e.target.value);
          }}
          className="h-[50px] w-11 flex-none cursor-pointer rounded-xl border border-border-strong bg-white p-1"
        />
        <input
          id={id}
          value={text}
          maxLength={7}
          spellCheck={false}
          autoComplete="off"
          aria-invalid={invalid || undefined}
          aria-describedby={invalid ? `${id}-error` : undefined}
          onChange={(e) => {
            setText(e.target.value);
            const next = e.target.value.trim().toLowerCase();
            const full = next.startsWith("#") ? next : `#${next}`;
            if (HEX.test(full)) onChange(full);
          }}
          className={cn(fieldClass, "min-w-0 px-2.5 uppercase")}
        />
      </div>
      {invalid && (
        <p id={`${id}-error`} className="mt-1 text-[13px] text-red-text">
          Use a colour like #1d2f5a.
        </p>
      )}
    </div>
  );
}
