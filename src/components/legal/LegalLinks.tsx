import Link from "next/link";

import { cn } from "@/lib/utils";

/**
 * Links to /terms and /privacy. `newTab` keeps a half-filled form open, for
 * checkout.
 */
export function LegalLinks({
  newTab = false,
  className,
}: {
  newTab?: boolean;
  className?: string;
}) {
  const props = newTab ? { target: "_blank", rel: "noopener noreferrer" } : {};
  const tab = newTab && <span className="sr-only"> (opens in a new tab)</span>;
  return (
    <p className={cn("text-sm text-ink-3", className)}>
      Read our full{" "}
      <Link href="/terms" className="text-green underline" {...props}>
        terms{tab}
      </Link>{" "}
      and{" "}
      <Link href="/privacy" className="text-green underline" {...props}>
        privacy policy{tab}
      </Link>
      .
    </p>
  );
}
