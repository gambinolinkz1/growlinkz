"use client";

import { labelClass } from "@/components/start/form-fields";
import { fontProblem, fontsFor } from "@/lib/logo/config";
import { LOGO_FONTS, type LogoFontId } from "@/lib/logo/font-list";
import { cssFontFamily } from "@/lib/logo/fonts";
import { cn } from "@/lib/utils";

/** Every logo font in its own letters; ones missing a letter are crossed out. */
export function FontPicker({
  value,
  letters,
  onChange,
}: {
  value: LogoFontId;
  letters: string;
  onChange: (font: LogoFontId) => void;
}) {
  return (
    <fieldset>
      <legend className={cn(labelClass, "mb-2")}>Font</legend>
      <div className="grid max-h-[212px] grid-cols-2 gap-1 overflow-y-auto rounded-xl border border-border p-1.5">
        {LOGO_FONTS.map((font) => {
          const on = font.id === value;
          const problem = fontProblem(font.id, letters);
          return (
            <button
              key={font.id}
              type="button"
              aria-pressed={on}
              disabled={problem !== null && !on}
              title={problem ?? undefined}
              onClick={() => onChange(font.id)}
              className={cn(
                "min-h-11 cursor-pointer truncate rounded-lg px-2.5 text-left text-[17px] disabled:cursor-not-allowed disabled:text-muted-foreground disabled:line-through",
                on ? "bg-ink text-white" : "text-ink hover:bg-bg",
              )}
              style={{
                fontFamily: `"${cssFontFamily(font.id)}", sans-serif`,
                fontWeight: font.weight,
              }}
            >
              {font.label}
            </button>
          );
        })}
      </div>
      {fontsFor(letters).length < LOGO_FONTS.length && (
        <p className="mt-1.5 text-[13px] text-muted-foreground">
          Crossed-out fonts don’t have every letter you typed.
        </p>
      )}
    </fieldset>
  );
}
