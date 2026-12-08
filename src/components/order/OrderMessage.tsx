import type { ReactNode } from "react";

/** A single centred card, for states with nothing to order. */
export function OrderMessage({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="mx-auto flex w-full max-w-[620px] flex-col items-start gap-3 rounded-[18px] border border-border bg-white p-6">
      <h1 className="text-[28px] leading-tight font-bold">{title}</h1>
      {children}
    </section>
  );
}

export const primaryLink =
  "inline-flex min-h-11 items-center rounded-full bg-ink px-5 py-2.5 font-semibold text-white no-underline hover:bg-ink-2";
