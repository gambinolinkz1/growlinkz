import type { ReactNode } from "react";

/** Same icon and heading position in every state, so nothing jumps. */
export function ConfirmationCard({
  icon,
  children,
}: {
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="mx-auto flex min-h-[320px] w-full max-w-[520px] flex-col items-center gap-3 rounded-[20px] border border-border bg-white px-5 py-8 text-center sm:px-8">
      <div className="relative mb-2 grid size-24 flex-none place-items-center">
        {icon}
      </div>
      {children}
    </section>
  );
}

export const confirmationTitle = "text-[28px] leading-tight font-bold";

/** Also the loading fallback, so it has no data and no client code. */
export function ConfirmingCard() {
  return (
    <ConfirmationCard
      icon={
        <>
          <span className="absolute inset-0 animate-soft-ring rounded-full bg-green-soft" />
          <span className="relative size-14 rounded-full border-4 border-lime bg-white" />
        </>
      }
    >
      <h1 className={confirmationTitle}>Confirming your payment…</h1>
      <p className="text-ink-3">
        This usually takes a few seconds. Keep this page open.
      </p>
    </ConfirmationCard>
  );
}
