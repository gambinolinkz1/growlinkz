"use client";

import {
  FieldError,
  fieldClass,
  labelClass,
} from "@/components/start/form-fields";
import { MAX_MOODS } from "@/lib/logo/brief";
import { LOGO_PALETTES } from "@/lib/logo/color";
import { MAX_NAME, MAX_TAGLINE } from "@/lib/logo/config";
import { INDUSTRIES, type IndustryId } from "@/lib/logo/industries";
import { MOODS, type Mood } from "@/lib/logo/moods";
import { cn } from "@/lib/utils";

import type { BrandDetails } from "./use-logo-builder";

const optional = (
  <span className="font-normal text-muted-foreground"> (optional)</span>
);

/** "Describe your brand": everything the generator starts from. */
export function BrandForm({
  details,
  onChange,
  onGenerate,
  generating,
  error,
  hasIdeas,
}: {
  details: BrandDetails;
  onChange: (details: BrandDetails) => void;
  onGenerate: () => void;
  generating: boolean;
  error: string | null;
  hasIdeas: boolean;
}) {
  const set = (changes: Partial<BrandDetails>) =>
    onChange({ ...details, ...changes });
  const toggleMood = (mood: Mood) =>
    set({
      moods: details.moods.includes(mood)
        ? details.moods.filter((m) => m !== mood)
        : [...details.moods, mood].slice(-MAX_MOODS),
    });

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        onGenerate();
      }}
      className="flex min-w-0 flex-[1_1_320px] flex-col gap-3 rounded-[20px] border border-border bg-white p-[22px] lg:max-w-[380px]"
    >
      <h1 className="text-[28px] leading-[1.1] font-bold">
        Describe your brand
      </h1>
      <p className="text-sm text-muted-foreground">
        We’ll draw logo ideas. Pick one, change anything, then add it to your
        order.
      </p>

      <label htmlFor="logo-name" className={labelClass}>
        Business name
      </label>
      <input
        id="logo-name"
        value={details.name}
        maxLength={MAX_NAME}
        onChange={(e) => set({ name: e.target.value })}
        placeholder="Crestgate Homes"
        autoComplete="organization"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? "logo-brief-error" : undefined}
        className={fieldClass}
      />

      <label htmlFor="logo-tagline" className={labelClass}>
        Tagline{optional}
      </label>
      <input
        id="logo-tagline"
        value={details.tagline}
        maxLength={MAX_TAGLINE}
        onChange={(e) => set({ tagline: e.target.value })}
        placeholder="Homes you can trust"
        autoComplete="off"
        className={fieldClass}
      />

      <label htmlFor="logo-description" className={labelClass}>
        What does your business do?
      </label>
      <textarea
        id="logo-description"
        rows={2}
        maxLength={300}
        value={details.description}
        onChange={(e) => set({ description: e.target.value })}
        placeholder="We sell and rent apartments in Lekki and Ajah"
        className={cn(fieldClass, "resize-y")}
      />

      <label htmlFor="logo-industry" className={labelClass}>
        Industry{optional}
      </label>
      <select
        id="logo-industry"
        value={details.industry ?? ""}
        onChange={(e) =>
          set({ industry: (e.target.value || null) as IndustryId | null })
        }
        className={fieldClass}
      >
        <option value="">Work it out from my description</option>
        {INDUSTRIES.map(({ id, label }) => (
          <option key={id} value={id}>
            {label}
          </option>
        ))}
      </select>

      <fieldset>
        <legend className={cn(labelClass, "mb-2")}>
          Up to three words for the feel{optional}
        </legend>
        <div className="flex flex-wrap gap-1.5">
          {MOODS.map((mood) => {
            const on = details.moods.includes(mood);
            return (
              <button
                key={mood}
                type="button"
                aria-pressed={on}
                onClick={() => toggleMood(mood)}
                className={cn(
                  "min-h-11 cursor-pointer rounded-full border px-3.5 text-sm font-semibold",
                  on
                    ? "border-ink bg-ink text-white"
                    : "border-border-strong bg-white text-ink",
                )}
              >
                {mood}
              </button>
            );
          })}
        </div>
      </fieldset>

      <PaletteGroup
        legend={<>Colours{optional}</>}
        selected={details.palette}
        // Pressing the chosen one again lets us pick.
        onPick={(palette) =>
          set({ palette: palette.id === details.palette ? null : palette.id })
        }
      />

      <button
        type="submit"
        disabled={generating}
        className="mt-1 min-h-11 cursor-pointer rounded-full bg-ink p-3.5 font-semibold text-white hover:bg-ink-2 disabled:cursor-wait disabled:opacity-80"
      >
        {generating
          ? "Drawing…"
          : hasIdeas
            ? "Draw new ideas"
            : "Show me logos"}
      </button>
      <div aria-live="polite" className="empty:hidden">
        <FieldError
          id="logo-brief-error"
          errors={error ? [error] : undefined}
        />
      </div>
    </form>
  );
}

/** Two-colour swatches, as on the canvas. */
export function PaletteGroup({
  legend,
  selected,
  onPick,
}: {
  legend: React.ReactNode;
  selected: string | null;
  onPick: (palette: (typeof LOGO_PALETTES)[number]) => void;
}) {
  return (
    <fieldset>
      <legend className={cn(labelClass, "mb-2")}>{legend}</legend>
      <div className="flex flex-wrap gap-1.5">
        {LOGO_PALETTES.map((palette) => {
          const on = palette.id === selected;
          return (
            <button
              key={palette.id}
              type="button"
              aria-pressed={on}
              aria-label={palette.label}
              title={palette.label}
              onClick={() => onPick(palette)}
              className={cn(
                "flex size-11 cursor-pointer overflow-hidden rounded-xl border-2 bg-white p-1",
                on ? "border-green" : "border-border",
              )}
            >
              <span
                className="h-full flex-1 rounded-l-lg"
                style={{ background: palette.primary }}
              />
              <span
                className="h-full flex-1 rounded-r-lg"
                style={{ background: palette.accent }}
              />
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
