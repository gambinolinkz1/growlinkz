"use client";

import { LOGO_PALETTES } from "@/lib/logo/color";

import { PaletteGroup } from "./BrandForm";
import { ColorField } from "./ColorField";

/** Ready-made pairs, or any two colours. */
export function BrandColors({
  value,
  onChange,
}: {
  value: { primary: string; accent: string };
  onChange: (colors: { primary?: string; accent?: string }) => void;
}) {
  const palette = LOGO_PALETTES.find(
    (p) => p.primary === value.primary && p.accent === value.accent,
  );
  return (
    <>
      <PaletteGroup
        legend="Colours"
        selected={palette?.id ?? null}
        onPick={({ primary, accent }) => onChange({ primary, accent })}
      />
      <div className="grid grid-cols-2 gap-3">
        {(["primary", "accent"] as const).map((key) => (
          <ColorField
            // A new colour from a palette replaces half-typed text.
            key={key + value[key]}
            label={key === "primary" ? "Main colour" : "Second colour"}
            value={value[key]}
            onChange={(hex) => onChange({ [key]: hex })}
          />
        ))}
      </div>
    </>
  );
}
