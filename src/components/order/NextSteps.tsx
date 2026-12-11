import { cn } from "@/lib/utils";

const REGISTRATION_STEPS = [
  "Paid",
  "Lawyer reviews your names",
  "Names filed with CAC",
  "Certificate ready",
];
const BRANDING_STEPS = ["Paid", "Files ready"];
/** Just paid, so the step after it is what happens now. */
const CURRENT = 1;

export function NextSteps({
  startMs,
  hasRegistration,
}: {
  startMs: number;
  hasRegistration: boolean;
}) {
  const steps = hasRegistration ? REGISTRATION_STEPS : BRANDING_STEPS;
  return (
    <div className="w-full text-left">
      <h2
        className="mb-3 animate-fade-up text-[19px] font-bold"
        style={{ animationDelay: `${startMs}ms` }}
      >
        What happens next
      </h2>
      <ol>
        {steps.map((step, i) => {
          const done = i < CURRENT;
          const current = i === CURRENT;
          return (
            <li
              key={step}
              aria-current={current ? "step" : undefined}
              className="relative flex animate-fade-up items-start gap-3 pb-4 last:pb-0"
              style={{ animationDelay: `${startMs + 200 + i * 250}ms` }}
            >
              {i < steps.length - 1 && (
                <span
                  className={cn(
                    "absolute top-6 bottom-0 left-[11px] w-0.5",
                    done ? "bg-green" : "bg-border",
                  )}
                />
              )}
              <span
                aria-hidden="true"
                className={cn(
                  "grid size-6 flex-none place-items-center rounded-full text-xs font-bold",
                  done && "bg-green text-white",
                  current && "border-2 border-green bg-lime",
                  !done && !current && "border-2 border-border-strong bg-white",
                )}
              >
                {done && "✓"}
              </span>
              <span
                className={cn(
                  "flex flex-wrap items-center gap-x-2 gap-y-1",
                  done || current
                    ? "font-semibold text-ink"
                    : "text-muted-foreground",
                )}
              >
                {step}
                {done && <span className="sr-only"> (done)</span>}
                {current && (
                  <span className="rounded-full bg-green-soft px-2.5 py-0.5 text-xs font-bold text-green-dark">
                    Next
                  </span>
                )}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
