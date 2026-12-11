import { DrawingSvg } from "@/components/logo/DrawingSvg";
import type { CardConfig } from "@/lib/cards/config";
import type { QrDrawing } from "@/lib/cards/layout";
import { composeCard } from "@/lib/cards/templates";
import { contrast } from "@/lib/logo/color";
import { cn } from "@/lib/utils";

type Props = {
  config: CardConfig;
  code: QrDrawing | null;
  /** Off only for paid cards and our own team. */
  watermark?: boolean;
  className?: string;
};

/** One side, cut to size. Backgrounds run past the edge, so it clips. */
export function CardSide({
  side,
  config,
  code,
  watermark = true,
  className,
}: Props & { side: "front" | "back" }) {
  const drawing = composeCard(config, code)[side];
  const dark = contrast(drawing.items[0].color, "#ffffff") > 4.5;
  return (
    <DrawingSvg
      drawing={drawing}
      label={`${side === "front" ? "Front" : "Back"} of the business card${config.details.name ? ` for ${config.details.name}` : ""}`}
      dark={dark}
      watermark={watermark}
      className={cn("block h-auto w-full overflow-hidden", className)}
    />
  );
}

/** Front and back on the grey table. */
export function CardSides({ className, ...props }: Props) {
  return (
    <div
      className={cn(
        "grid justify-items-center gap-5 rounded-[20px] bg-[#E9ECE4] p-5 sm:p-7",
        className,
      )}
    >
      {(["front", "back"] as const).map((side) => (
        <figure
          key={side}
          className="flex w-full max-w-[400px] flex-col items-center gap-2"
        >
          <CardSide
            {...props}
            side={side}
            className="rounded-[10px] shadow-[0_18px_34px_-20px_rgba(0,0,0,.55)]"
          />
          <figcaption className="text-xs font-semibold text-ink-3">
            {side === "front" ? "Front" : "Back"}
          </figcaption>
        </figure>
      ))}
    </div>
  );
}
