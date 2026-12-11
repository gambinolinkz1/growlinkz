"use client";

import { useId, type ReactNode } from "react";

import { fieldClass, labelClass } from "@/components/start/form-fields";
import { HEX } from "@/lib/logo/color";
import { isHardToReadOnWhite } from "@/lib/logo/drawing";
import {
  BADGE_SHAPES,
  ICON_GAP,
  LAYOUTS,
  LETTER_SPACING,
  MAX_NAME,
  MAX_TAGLINE,
  type LogoConfig,
} from "@/lib/logo/config";
import { cn } from "@/lib/utils";

import { BrandColors } from "./BrandColors";
import { Choices } from "./Choices";
import { FontPicker } from "./FontPicker";
import { IconPicker } from "./IconPicker";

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
        <FontPicker
          value={config.font}
          letters={letters}
          onChange={(font) => set({ font })}
        />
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
        <BrandColors value={config} onChange={set} />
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
