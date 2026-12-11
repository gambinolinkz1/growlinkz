import Link from "next/link";
import type { ReactNode } from "react";

import { logoQuery } from "@/lib/logo/links";

/** The customer's design on the order page, or a nudge to make one. */
export function ChosenLogo({
  checkId,
  logoId,
  preview,
  included,
}: {
  checkId: string;
  logoId: string | null;
  preview: ReactNode;
  /** A logo is ticked, alone or in the bundle. */
  included: boolean;
}) {
  if (!logoId && !included) return null;
  return (
    <section
      aria-labelledby="chosen-logo"
      className="flex flex-col gap-2 rounded-[18px] border border-border bg-white p-5"
    >
      <h2 id="chosen-logo" className="text-[19px] font-bold">
        Your logo
      </h2>
      {preview}
      <p role="status" className="text-sm text-ink-3">
        {!logoId
          ? "Design it now, or after you pay from your tracking page."
          : included
            ? "This is the logo we’ll make your files from. The watermark goes once you’ve paid."
            : "You’ve unticked the logo, so this design won’t be part of your order."}
      </p>
      <Link
        href={`/start/logo?${logoQuery({ check: checkId, design: logoId })}`}
        className="inline-flex min-h-11 items-center self-start text-sm font-semibold text-green hover:text-green-dark"
      >
        {logoId ? "Change your logo" : "Design your logo now"}
      </Link>
      {logoId && (
        <Link
          href={`/start/order?${logoQuery({ logo: logoId })}`}
          className="inline-flex min-h-11 items-center self-start text-sm font-semibold text-green hover:text-green-dark"
        >
          Order only the logo, without registering
        </Link>
      )}
    </section>
  );
}
