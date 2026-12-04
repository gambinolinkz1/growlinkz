import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

export function Eyebrow({ className, ...props }: ComponentProps<"p">) {
  return (
    <p
      className={cn(
        "mb-2.5 text-sm font-semibold tracking-[0.08em] text-green uppercase",
        className,
      )}
      {...props}
    />
  );
}
