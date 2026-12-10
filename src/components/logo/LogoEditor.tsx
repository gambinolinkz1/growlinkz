"use client";

import { useId, type ReactNode } from "react";

import { fieldClass, labelClass } from "@/components/start/form-fields";
import { HEX, LOGO_PALETTES } from "@/lib/logo/color";
import { isHardToReadOnWhite } from "@/lib/logo/drawing";
import {
  BADGE_SHAPES,
  fontProblem,
  fontsFor,
  ICON_GAP,
  LAYOUTS,
  LETTER_SPACING,
  MAX_NAME,
  MAX_TAGLINE,
  type LogoConfig,
} from "@/lib/logo/config";
import { LOGO_FONTS } from "@/lib/logo/font-list";
import { cssFontFamily } from "@/lib/logo/fonts";
import { cn } from "@/lib/utils";

import { PaletteGroup } from "./BrandForm";
import { ColorField } from "./ColorField";
import { IconPicker } from "./IconPicker";

const chip = (on: boolean) =>
  cn(
    "min-h-11 cursor-pointer rounded-full border px-3.5 text-sm font-semibold",
    on
      ? "border-ink bg-ink text-white"
      : "border-border-strong bg-white text-ink",
  );

function Choices<T extends string>({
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

function Slider({
  label,
  value,
  onChange,
  ...range
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <input
        id={id}
        type="range"
        value={value}
        {...range}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-11 w-full cursor-pointer accent-green"
      />
    </div>
  );
}

const Group = ({ children }: { children: ReactNode }) => (
  <div className="flex min-w-0 flex-col gap-4">{children}</div>
);

/** Every setting of one logo. The previews beside it update as you type. */
export function LogoEditor({
  config,
  onChange,
}: {
  config: LogoConfig;
  onChange: (config: LogoConfig) => void;
}) {
  const set = (changes: Partial<LogoConfig>) =>
    onChange({ ...config, ...changes });
  const palette = LOGO_PALETTES.find(
    (p) => p.primary === config.primary && p.accent === config.accent,
  );
  const hasIcon = config.layout !== "wordmark";
  const letters = config.name + config.tagline;

  return (
    <div className="grid gap-x-6 gap-y-4 rounded-[20px] border border-border bg-white p-[22px] md:grid-cols-2">
      <Group>
        <div>
          <label htmlFor="edit-name" className={labelClass}>
            Name on the logo
          </label>
          <input
            id="edit-name"
            value={config.name}
            maxLength={MAX_NAME}
            onChange={(e) => set({ name: e.target.value })}
            autoComplete="off"
            className={cn(fieldClass, "mt-1.5")}
          />
        </div>
        <div>
          <label htmlFor="edit-tagline" className={labelClass}>
            Tagline on the logo
          </label>
          <input
            id="edit-tagline"
            value={config.tagline}
            maxLength={MAX_TAGLINE}
            onChange={(e) => set({ tagline: e.target.value })}
            autoComplete="off"
            className={cn(fieldClass, "mt-1.5")}
          />
        </div>
        <Choices
          legend="Layout"
          options={LAYOUTS}
          value={config.layout}
          onChange={(layout) => set({ layout })}
        />
        {config.layout === "badge" && (
          <Choices
            legend="Badge shape"
            options={BADGE_SHAPES}
            value={config.shape}
            onChange={(shape) => set({ shape })}
          />
        )}
        <fieldset>
          <legend className={cn(labelClass, "mb-2")}>Font</legend>
          <div className="grid max-h-[212px] grid-cols-2 gap-1 overflow-y-auto rounded-xl border border-border p-1.5">
            {LOGO_FONTS.map((font) => {
              const on = font.id === config.font;
              const problem = fontProblem(
                font.id,
                config.name + config.tagline,
              );
              return (
                <button
                  key={font.id}
                  type="button"
                  aria-pressed={on}
                  disabled={problem !== null && !on}
                  title={problem ?? undefined}
                  onClick={() => set({ font: font.id })}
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
        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-semibold">
          <input
            type="checkbox"
            checked={config.uppercase}
            onChange={(e) => set({ uppercase: e.target.checked })}
            className="size-[22px] flex-none accent-green"
          />
          All capitals
        </label>
      </Group>
      <Group>
        <PaletteGroup
          legend="Colours"
          selected={palette?.id ?? null}
          onPick={({ primary, accent }) => set({ primary, accent })}
        />
        <div className="grid grid-cols-2 gap-3">
          {(["primary", "accent"] as const).map((key) => (
            <ColorField
              // A new colour from a palette replaces half-typed text.
              key={key + config[key]}
              label={key === "primary" ? "Main colour" : "Second colour"}
              value={config[key]}
              onChange={(value) => set({ [key]: value })}
            />
          ))}
        </div>
        {HEX.test(config.primary) && isHardToReadOnWhite(config) && (
          <p role="note" className="text-[13px] font-semibold text-amber-text">
            This main colour is hard to read on white. A darker one works better
            on paper and signs.
          </p>
        )}
        {hasIcon && (
          <IconPicker value={config.icon} onChange={(icon) => set({ icon })} />
        )}
        <Slider
          label="Space between letters"
          {...LETTER_SPACING}
          value={config.letterSpacing}
          onChange={(letterSpacing) => set({ letterSpacing })}
        />
        {hasIcon && (
          <Slider
            label="Space beside the icon"
            {...ICON_GAP}
            value={config.iconGap}
            onChange={(iconGap) => set({ iconGap })}
          />
        )}
      </Group>
    </div>
  );
}
