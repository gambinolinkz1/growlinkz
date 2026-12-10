"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";

import { logoQuery } from "@/lib/logo/links";

/** The logo carried through the name check, as ?logo=. */
export function useSavedLogo() {
  return useSearchParams().get("logo");
}

/** Says the logo is kept while they check their names. */
export function SavedLogoNotice() {
  const logo = useSavedLogo();
  if (!logo) return null;
  return (
    <p
      role="note"
      className="w-full rounded-[14px] border border-lime bg-green-soft px-4 py-3 text-sm text-green-dark"
    >
      <strong>Your logo is saved.</strong> Check your names here first, then
      we’ll add it to your order.
    </p>
  );
}

/** "Design your logo" under the results, keeping the names. */
export function LogoCta({ checkId }: { checkId: string }) {
  const logo = useSavedLogo();
  return (
    <article className="flex flex-wrap items-center justify-between gap-4 rounded-[18px] border border-border bg-white p-5">
      <div className="min-w-0 flex-[1_1_260px]">
        <h2 className="text-xl font-bold">
          {logo ? "Your logo is saved" : "See logo ideas for your name"}
        </h2>
        <p className="text-sm text-muted-foreground">
          {logo
            ? "It goes with your order. You can still change it."
            : "Free to try. Add the one you like to your order."}
        </p>
      </div>
      <Link
        href={`/start/logo?${logoQuery({ check: checkId, design: logo })}`}
        className="inline-flex min-h-11 items-center rounded-full border border-ink bg-white px-5 font-semibold text-ink no-underline hover:bg-bg"
      >
        {logo ? "Change your logo" : "Design your logo"}
      </Link>
    </article>
  );
}
