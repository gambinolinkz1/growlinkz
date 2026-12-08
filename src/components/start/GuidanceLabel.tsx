import { cn } from "@/lib/utils";

/** Required on every name and SCUML result (docs/code-standards.md). */
export function GuidanceLabel({ onDark = false }: { onDark?: boolean }) {
  return (
    <p
      className={cn(
        "text-xs",
        onDark ? "text-on-dark-muted" : "text-muted-foreground",
      )}
    >
      Pre-check only — confirmed by CAC / our lawyer.
    </p>
  );
}
