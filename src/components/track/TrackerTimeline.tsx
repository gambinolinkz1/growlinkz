import { formatLagos } from "@/lib/lagos-time";
import type { TimelineStep } from "@/lib/order-status";
import { cn } from "@/lib/utils";

/** Vertical steps: done = green dot with tick, now = lime dot, next = outline. */
export function TrackerTimeline({ steps }: { steps: TimelineStep[] }) {
  return (
    <ol className="flex flex-col">
      {steps.map((step, index) => {
        const last = index === steps.length - 1;
        return (
          <li
            key={step.key}
            aria-current={step.state === "current" ? "step" : undefined}
            className="flex gap-3.5"
          >
            <div className="flex flex-col items-center">
              <span
                aria-hidden="true"
                className={cn(
                  "grid size-[30px] flex-none place-items-center rounded-full border-2 text-sm font-bold",
                  step.state === "done" && "border-green bg-green text-white",
                  step.state === "current" && "border-green bg-lime text-ink",
                  step.state === "next" && "border-border-strong bg-white",
                )}
              >
                {step.state === "done"
                  ? "✓"
                  : step.state === "current"
                    ? "•"
                    : ""}
              </span>
              {!last && (
                <span
                  className={cn(
                    "min-h-[22px] w-0.5 flex-1",
                    step.state === "done" ? "bg-green" : "bg-border",
                  )}
                />
              )}
            </div>
            <div className={cn("flex-1", !last && "pb-[18px]")}>
              <div className="flex flex-wrap justify-between gap-x-2.5">
                <span
                  className={cn(
                    "font-bold",
                    step.state === "next"
                      ? "text-muted-foreground"
                      : "text-ink",
                  )}
                >
                  {step.title}
                  {step.state === "current" ? (
                    <span className="ml-2 rounded-full bg-green-soft px-2.5 py-0.5 text-xs font-bold text-green-dark">
                      Now
                    </span>
                  ) : (
                    <span className="sr-only">
                      {step.state === "done" ? " (done)" : " (next)"}
                    </span>
                  )}
                </span>
                <span className="text-[13px] text-muted-foreground">
                  {step.at ? (
                    <time dateTime={step.at.toISOString()}>
                      {formatLagos(step.at)}
                    </time>
                  ) : step.state === "next" ? (
                    "Next"
                  ) : null}
                </span>
              </div>
              <p className="text-sm text-ink-3">{step.detail}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
