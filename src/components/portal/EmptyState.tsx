import type { ReactNode } from "react";

/** Says what will be here and what makes it appear. */
export function EmptyState({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="px-5 py-8 text-center">
      <p className="font-heading text-lg font-bold">{title}</p>
      <p className="mx-auto mt-1 max-w-[52ch] text-sm text-muted-foreground">
        {children}
      </p>
    </div>
  );
}
