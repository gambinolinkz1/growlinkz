"use client";

import type { ReactNode } from "react";

import { BrandColors } from "@/components/logo/BrandColors";
import { Choices } from "@/components/logo/Choices";
import { FontPicker } from "@/components/logo/FontPicker";
import {
  CARD_SIZES,
  CARD_TEMPLATES,
  type CardConfig,
} from "@/lib/cards/config";
import type { LogoConfig } from "@/lib/logo/config";
import { cn } from "@/lib/utils";

import { CardForm } from "./CardForm";
import { CardSide, CardSides } from "./CardPreview";
import { ScanPanel } from "./ScanPanel";
import { useCardBuilder } from "./use-card-builder";

const SIZES = CARD_SIZES.map(({ id, label, hint }) => ({
  id,
  label: hint ? `${label} (${hint})` : label,
}));

export type CardActions = {
  config: CardConfig;
  /** Runs with the finished card, or points at what needs fixing. */
  submit: (then: (card: CardConfig) => void) => void;
  /** What to fix, after a try with something missing. */
  problem: string | null;
};

/**
 * Details → design → colours and font, with front and back always in view.
 * `children` draws what happens next: order, add or replace.
 */
export function CardBuilder({
  start,
  ownLogo,
  watermark = true,
  children,
}: {
  start: CardConfig;
  /** The logo this card may use; null means only the business name. */
  ownLogo: LogoConfig | null;
  /** Off for our own team only. */
  watermark?: boolean;
  children: (actions: CardActions) => ReactNode;
}) {
  const builder = useCardBuilder(start, ownLogo);
  const { config, code, set, ready } = builder;
  const letters =
    config.details.name +
    (config.mode === "name" ? config.logo.name + config.logo.tagline : "");

  return (
    <div className="flex flex-wrap items-start gap-6">
      <CardForm builder={builder} ownLogo={ownLogo} />
      <div className="flex min-w-0 flex-[2_1_620px] flex-col gap-4 max-sm:basis-full">
        <section aria-labelledby="designs-heading">
          <h2 id="designs-heading" className="mb-3 text-xl font-bold">
            Suggested designs
          </h2>
          <div
            role="group"
            aria-label="Card designs"
            className="grid grid-cols-2 gap-2.5 sm:grid-cols-4"
          >
            {CARD_TEMPLATES.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                aria-pressed={id === config.template}
                aria-label={label}
                onClick={() => set({ template: id })}
                className={cn(
                  "flex min-w-0 cursor-pointer flex-col gap-1.5 rounded-[14px] border-2 bg-white p-2 text-left",
                  id === config.template ? "border-green" : "border-border",
                )}
              >
                <span
                  aria-hidden="true"
                  className="block overflow-hidden rounded-md border border-track"
                >
                  <CardSide
                    side="front"
                    config={{ ...config, template: id }}
                    code={code}
                    watermark={watermark}
                  />
                </span>
                <span className="text-[13px] font-semibold">{label}</span>
              </button>
            ))}
          </div>
        </section>

        <CardSides config={config} code={code} watermark={watermark} />
        <ScanPanel qr={config.qr} code={code} />

        <div className="grid gap-x-6 gap-y-4 rounded-[20px] border border-border bg-white p-[22px] md:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-4">
            <BrandColors value={config} onChange={set} />
            <Choices
              legend="Card size"
              options={SIZES}
              value={config.size}
              onChange={(size) => set({ size })}
            />
            <p className="text-[13px] text-muted-foreground">
              Ask your printer which size they cut. The print file adds 3 mm of
              colour all round for cutting.
            </p>
          </div>
          <FontPicker
            value={config.font}
            letters={letters}
            onChange={(font) => set({ font })}
          />
        </div>
        {children({
          config,
          submit: (then) => (ready ? then(ready) : builder.showProblems()),
          problem: ready ? null : builder.shownProblem,
        })}
      </div>
    </div>
  );
}
